import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import mongoose, { ConnectOptions } from 'mongoose';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';

dotenv.config();

const app = express();
const JWT_SECRET = process.env.JWT_SECRET!;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD!;
const MONGODB_URI = process.env.MONGODB_URI!;

// Middlewares globales
app.use(cors());
app.use(express.json());

// =========================================================================
// CONEXIÓN MAESTRA OPTIMIZADA PARA PLATAFORMAS SERVERLESS (VERCEL)
// =========================================================================
let isConnected = false; // Variable en caché para rastrear el canal con MongoDB Atlas

const connectDB = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  // Si la conexión sigue activa en la memoria del contenedor, pasamos directo a la ruta
  if (isConnected && mongoose.connection.readyState === 1) {
    return next();
  }

  try {
    console.log(
      '[Mongo] Canal inactivo detectado. Levantando conexión fresca...',
    );

    const options: ConnectOptions = {
      bufferCommands: false, // Evita que Mongoose ponga peticiones en fila de espera infinita
    };
    // serverSelectionTimeoutMS va en la URI: los tipos de Mongoose en Vercel no lo reconocen como opción
    const separator = MONGODB_URI.includes('?') ? '&' : '?';
    const uri = `${MONGODB_URI}${separator}serverSelectionTimeoutMS=5000`;
    const db = await mongoose.connect(uri, options);

    isConnected = db.connections[0].readyState === 1;
    console.log('¡Connected successfully to MongoDB Atlas!');
    next();
  } catch (err: any) {
    console.error('MongoDB connection error:', err.message);
    res
      .status(500)
      .json({ error: 'Database Connection Error', message: err.message });
  }
};

// Inyectamos el conector inteligente de base de datos de forma global para todas las rutas de la API
app.use(connectDB);

// Limitador de intentos para el inicio de sesión
const loginLimiter = rateLimit({
  windowMs: 16 * 60 * 1000, // 16 minutos
  max: 5,
  message: { error: 'Too many login attempts, please try again in 16 minutes' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Modelos y Esquemas (Se mantienen idénticos)
const ProjectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    url: { type: String, required: true },
    technologies: [{ type: String }],
  },
  { timestamps: true },
);
// Evitamos la sobreescritura de modelos en caliente de Mongoose en Vercel
const ProjectModel =
  mongoose.models.Project || mongoose.model('Project', ProjectSchema);

const StrengthSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    definition: { type: String, required: true },
  },
  { timestamps: true },
);
const StrengthModel =
  mongoose.models.Strength || mongoose.model('Strength', StrengthSchema);

const ProfileSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    profession: { type: String, required: true },
    photoUrl: { type: String, required: true },
    whoamI: { type: String, required: true },
    email: { type: String, required: true },
    linkedinUrl: { type: String, required: true },
    whatsappUrl: { type: String, required: true },
    cvUrl: { type: String, required: true },
    technologies: [
      {
        name: { type: String, required: true },
        iconClass: { type: String, required: true },
      },
    ],
  },
  { timestamps: true },
);
const ProfileModel =
  mongoose.models.Profile || mongoose.model('Profile', ProfileSchema);

// Middleware para verificar token JWT
function verifyToken(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    res.status(401).json({ error: 'No token provided' });
    return;
  }

  try {
    jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(403).json({ error: 'Invalid or expired token' });
  }
}

// -------------------------------------------------------------------------
// OPEN GRAPH: imagen de cada proyecto leída desde su propia página
// -------------------------------------------------------------------------
// Caché en memoria: en Vercel el contenedor se reutiliza entre peticiones,
// así no visitamos las páginas de los proyectos en cada carga del portafolio.
const ogCache = new Map<string, { imageUrl: string | null; expires: number }>();
const OG_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 horas

async function fetchOgImage(pageUrl: string): Promise<string | null> {
  const cached = ogCache.get(pageUrl);
  if (cached && cached.expires > Date.now()) {
    return cached.imageUrl;
  }

  let imageUrl: string | null = null;
  try {
    const parsed = new URL(pageUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw new Error('Unsupported protocol');
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    const response = await fetch(pageUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PortfolioBot/1.0)' },
    });
    clearTimeout(timeout);
    if (response.ok) {
      const html = (await response.text()).slice(0, 200000);
      const match =
        html.match(
          /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
        ) ||
        html.match(
          /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
        );
      if (match) {
        // Si la imagen viene como ruta relativa, la volvemos absoluta
        imageUrl = new URL(match[1], pageUrl).href;
      }
    }
  } catch {
    imageUrl = null;
  }

  ogCache.set(pageUrl, { imageUrl, expires: Date.now() + OG_CACHE_TTL_MS });
  return imageUrl;
}

// -------------------------------------------------------------------------
// RUTAS DE LA API (Mantienen su lógica intacta y segura)
// -------------------------------------------------------------------------

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Portfolio is online' });
});

app.post('/api/auth/login', loginLimiter, (req, res) => {
  const { password } = req.body;
  if (password !== ADMIN_PASSWORD) {
    res.status(401).json({ error: 'Invalid password' });
    return;
  }
  const token = jwt.sign({ role: 'admin' }, JWT_SECRET, { expiresIn: '8h' });
  res.json({ token });
});

app.post('/api/projects', verifyToken, async (req, res) => {
  try {
    const { title, description, url, technologies } = req.body;
    if (!title || !description || !url) {
      res.status(400).json({ error: 'Missing required fields' });
      return;
    }
    const newProject = new ProjectModel({
      title,
      description,
      url,
      technologies: Array.isArray(technologies) ? technologies : [],
    });
    const savedProject = await newProject.save();
    res.status(201).json({ message: 'Project saved', data: savedProject });
  } catch (error) {
    console.error('Database insertion error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.get('/api/projects', async (req, res) => {
  try {
    const projects = await ProjectModel.find().lean();
    // Cada proyecto sale con su imageUrl, leída del og:image de su página.
    // Si una página no responde o no tiene og:image, imageUrl va en null
    // y el frontend simplemente no muestra imagen en esa tarjeta.
    const enriched = await Promise.all(
      projects.map(async (project: any) => ({
        ...project,
        imageUrl: await fetchOgImage(project.url),
      })),
    );
    res.status(200).json(enriched);
  } catch (error) {
    console.error('Database query error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.delete('/api/projects/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    await ProjectModel.findByIdAndDelete(id);
    res.status(200).json({ message: 'Project deleted successfully' });
  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.patch('/api/projects/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, url, technologies } = req.body;
    const updated = await ProjectModel.findByIdAndUpdate(
      id,
      {
        title,
        description,
        url,
        technologies: Array.isArray(technologies) ? technologies : [],
      },
      { new: true },
    );
    res
      .status(200)
      .json({ message: 'Project updated successfully', data: updated });
  } catch (error) {
    console.error('Project update error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.get('/api/strengths', async (req, res) => {
  try {
    const strengths = await StrengthModel.find();
    res.status(200).json(strengths);
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.post('/api/strengths', verifyToken, async (req, res) => {
  try {
    const { title, definition } = req.body;
    if (!title || !definition) {
      res.status(400).json({ error: 'Missing required fields' });
      return;
    }
    const newStrength = new StrengthModel({ title, definition });
    const saved = await newStrength.save();
    res.status(201).json({ message: 'Strength saved', data: saved });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.patch('/api/strengths/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, definition } = req.body;
    const updated = await StrengthModel.findByIdAndUpdate(
      id,
      { title, definition },
      { new: true },
    );
    res.status(200).json({ message: 'Strength updated', data: updated });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.delete('/api/strengths/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    await StrengthModel.findByIdAndDelete(id);
    res.status(200).json({ message: 'Strength deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.get('/api/profile', async (req, res) => {
  try {
    let profile = await ProfileModel.findOne();
    if (!profile) {
      profile = await ProfileModel.create({
        name: 'Luis Angel Ontiveros Alvarez',
        profession: 'Full Stack Software Developer Jr.',
        photoUrl: '/Angel.png',
        whoamI:
          'Electronics Engineer and Junior Software Developer focused on full-stack web development with Node.js, Angular and MongoDB. I have built and deployed four complete applications with JWT authentication, REST APIs and an AI integration (Gemini API). AWS Certified Cloud Practitioner. Seeking a junior role where I can apply what I have learned and keep growing with an experienced team.',
        email: 'angel0ntialv21@gmail.com',
        linkedinUrl:
          'https://www.linkedin.com/in/luis-angel-ontiveros-alvarez-568146345/',
        whatsappUrl: 'https://wa.me/526182945349',
        cvUrl: '/CV_Luis_Angel_Ontiveros_ENG.pdf',
        technologies: [
          { name: 'HTML5', iconClass: 'devicon-html5-plain colored' },
          { name: 'CSS3', iconClass: 'devicon-css3-plain colored' },
          { name: 'JavaScript', iconClass: 'devicon-javascript-plain colored' },
          { name: 'TypeScript', iconClass: 'devicon-typescript-plain colored' },
          { name: 'Angular', iconClass: 'devicon-angularjs-plain colored' },
          { name: 'Node.js', iconClass: 'devicon-nodejs-plain colored' },
          { name: 'Express', iconClass: 'devicon-express-original colored' },
          { name: 'MongoDB', iconClass: 'devicon-mongodb-plain colored' },
          {
            name: 'AWS',
            iconClass: 'devicon-amazonwebservices-plain-wordmark colored',
          },
          { name: 'Java', iconClass: 'devicon-java-plain colored' },
          { name: 'Spring Boot', iconClass: 'devicon-spring-plain colored' },
        ],
      });
    }
    res.status(200).json(profile);
  } catch (error) {
    console.error('Profile query error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.patch('/api/profile', verifyToken, async (req, res) => {
  try {
    const {
      name,
      profession,
      photoUrl,
      whoamI,
      email,
      linkedinUrl,
      whatsappUrl,
      cvUrl,
      technologies,
    } = req.body;
    const updated = await ProfileModel.findOneAndUpdate(
      {},
      {
        name,
        profession,
        photoUrl,
        whoamI,
        email,
        linkedinUrl,
        whatsappUrl,
        cvUrl,
        technologies,
      },
      { new: true, runValidators: true, upsert: true },
    );
    res.status(200).json({ message: 'Profile updated', data: updated });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Encendido del puerto condicional (Ajustado para no chocar con las Serverless de Vercel)
if (process.env.NODE_ENV !== 'production') {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
  });
}

export default app; // Obligatorio para mapear las funciones serverless de Vercel
