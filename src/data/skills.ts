export type Skill = {
  name: string;
};

export type SkillDomain = {
  domain: string;
  skills: Skill[];
};

export const skillDomains: SkillDomain[] = [
  {
    domain: 'Languages',
    skills: [
      { name: 'Python' },
      { name: 'TypeScript' },
      { name: 'Java' },
      { name: 'Rust' },
      { name: 'JavaScript' },
      { name: 'Kotlin' },
      { name: 'Dart' },
      { name: 'HTML/CSS' },
      { name: 'SQL' },
    ],
  },
  {
    domain: 'AI & Machine Learning',
    skills: [
      { name: 'TensorFlow' },
      { name: 'PyTorch' },
      { name: 'scikit-learn' },
      { name: 'OpenCV' },
      { name: 'MediaPipe' },
      { name: 'Hugging Face' },
      { name: 'LangChain' },
      { name: 'RAG' },
      { name: 'Pinecone' },
      { name: 'NLP' },
      { name: 'Computer Vision' },
      { name: 'LLM' },
      { name: 'Prompt Engineering' },
      { name: 'AI Automation' },
    ],
  },
  {
    domain: 'Data Science',
    skills: [
      { name: 'Pandas' },
      { name: 'NumPy' },
      { name: 'Data Analysis' },
      { name: 'Streamlit' },
      { name: 'Recharts' },
      { name: 'MATLAB' },
      { name: 'Jupyter' },
    ],
  },
  {
    domain: 'Development',
    skills: [
      { name: 'React.js' },
      { name: 'Next.js' },
      { name: 'Vite' },
      { name: 'Tailwind CSS' },
      { name: 'GSAP' },
      { name: 'Three.js' },
      { name: 'FastAPI' },
      { name: 'Spring Boot' },
      { name: 'Node.js' },
      { name: 'Express.js' },
      { name: 'REST API' },
      { name: 'WebSockets' },
      { name: 'Flutter' },
      { name: 'Android' },
      { name: 'Makepad' },
      { name: 'Jetpack Compose' },
      { name: 'Docker' },
      { name: 'GitHub' },
      { name: 'Frontend Dev' },
      { name: 'Shadcn UI' },
      { name: 'npm' },
      { name: 'Vercel' },
      { name: 'Cloudflare' },
      { name: 'VS Code' },
      { name: 'Cursor' },
    ],
  },
  {
    domain: 'Data Tools',
    skills: [
      { name: 'PostgreSQL' },
      { name: 'MySQL' },
      { name: 'SQLite' },
      { name: 'Redis' },
      { name: 'SQLAlchemy' },
      { name: 'Prisma' },
      { name: 'Supabase' },
      { name: 'Neon' },
      { name: 'Excel' },
      { name: 'Tableau' },
      { name: 'Statistical Analysis' },
    ],
  },
  {
    domain: 'OS & Tools',
    skills: [
      { name: 'Linux' },
      { name: 'Git' },
      { name: 'GitHub Actions' },
      { name: 'Cargo' },
      { name: 'Bash' },
      { name: 'Shell Commands' },
    ],
  },
];
