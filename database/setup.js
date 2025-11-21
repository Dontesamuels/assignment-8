// database/setup.js
require('dotenv').config();
const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');

// Database connection (SQLite)
const DB_NAME = process.env.DB_NAME || 'task_management.db';
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, '..', DB_NAME),
  logging: false
});

// ========================
// MODELS
// ========================

// User model
const User = sequelize.define("User", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  username: { type: DataTypes.STRING, allowNull: false },
  email: { type: DataTypes.STRING, allowNull: false, unique: true },
  password: { type: DataTypes.STRING, allowNull: false }
});

// Project model
const Project = sequelize.define("Project", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING, allowNull: false },
  description: { type: DataTypes.TEXT },
  userId: { type: DataTypes.INTEGER }
});

// Task model
const Task = sequelize.define("Task", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING, allowNull: false },
  description: { type: DataTypes.TEXT },
  completed: { type: DataTypes.BOOLEAN, defaultValue: false },
  projectId: { type: DataTypes.INTEGER }
});

// ========================
// RELATIONSHIPS
// ========================
User.hasMany(Project, { foreignKey: "userId", onDelete: "CASCADE" });
Project.belongsTo(User, { foreignKey: "userId" });

Project.hasMany(Task, { foreignKey: "projectId", onDelete: "CASCADE" });
Task.belongsTo(Project, { foreignKey: "projectId" });

// ========================
// EXPORT MODELS
// ========================
module.exports = { sequelize, User, Project, Task };

// ========================
// DATABASE SETUP SCRIPT
// ========================
if (require.main === module) {
  (async () => {
    const args = process.argv.slice(2);
    const shouldSeed = args.includes("--seed");

    try {
      await sequelize.sync({ force: true });
      console.log("✅ Database synced successfully!");

      if (shouldSeed) {
        console.log("🌱 Seeding database...");

        const bcrypt = require("bcryptjs");
        const passwordHash = await bcrypt.hash("password123", 10);

        const user = await User.create({
          username: "demo",
          email: "demo@example.com",
          password: passwordHash
        });

        const project = await Project.create({
          title: "Demo Project",
          description: "This is a demo project.",
          userId: user.id
        });

        await Task.create({
          title: "Demo Task",
          description: "This is a demo task.",
          projectId: project.id
        });

        console.log("🌱 Seed complete! Demo login:");
        console.log("   Email: demo@example.com");
        console.log("   Password: password123");
      }

      process.exit(0);
    } catch (err) {
      console.error("❌ Error during setup:", err);
      process.exit(1);
    }
  })();
}
