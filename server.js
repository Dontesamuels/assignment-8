// server.js
require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const session = require('express-session');
const bcrypt = require('bcryptjs');

const { sequelize, User, Project, Task } = require('./database/setup');
const auth = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(bodyParser.json());

app.use(session({
  secret: process.env.SESSION_SECRET || 'keyboard cat',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false }
}));

// --- Registration ---
app.post('/api/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) return res.status(400).json({ message: 'Missing fields' });

    const existing = await User.findOne({ where: { email } });
    if (existing) return res.status(400).json({ message: 'Email already in use' });

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ username, email, password: hashed });

    res.json({ message: 'User registered', user: { id: user.id, username: user.username, email: user.email } });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// --- Login ---
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ where: { email } });
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ message: 'Invalid credentials' });

    req.session.userId = user.id;
    res.json({ message: 'Login successful' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// --- Logout ---
app.post('/api/logout', (req, res) => {
  req.session.destroy(err => {
    if (err) return res.status(500).json({ message: 'Logout failed' });
    res.json({ message: 'Logged out successfully' });
  });
});

// --- Protected: get projects ---
app.get('/api/projects', auth, async (req, res) => {
  const projects = await Project.findAll({ where: { userId: req.user.id }, include: [Task] });
  res.json(projects);
});

// --- Create project ---
app.post('/api/projects', auth, async (req, res) => {
  const { title, description } = req.body;
  const project = await Project.create({ title, description, userId: req.user.id });
  res.json(project);
});

// --- Create task ---
app.post('/api/projects/:projectId/tasks', auth, async (req, res) => {
  const project = await Project.findByPk(req.params.projectId);
  if (!project || project.userId !== req.user.id) return res.status(403).json({ message: 'Forbidden' });

  const { title, description } = req.body;
  const task = await Task.create({ title, description, projectId: project.id });
  res.json(task);
});

// --- Update task ---
app.put('/api/tasks/:id', auth, async (req, res) => {
  const task = await Task.findByPk(req.params.id, { include: [Project] });
  if (!task || task.Project.userId !== req.user.id) return res.status(403).json({ message: 'Forbidden' });

  await task.update(req.body);
  res.json(task);
});

// --- Delete task ---
app.delete('/api/tasks/:id', auth, async (req, res) => {
  const task = await Task.findByPk(req.params.id, { include: [Project] });
  if (!task || task.Project.userId !== req.user.id) return res.status(403).json({ message: 'Forbidden' });

  await task.destroy();
  res.json({ message: 'Task deleted' });
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
