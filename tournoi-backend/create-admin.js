const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('./models/User.model');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/the-bunker';

async function createAdmin() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connecté à MongoDB');

    // Vérifier si l'admin existe déjà
    const existingAdmin = await User.findOne({ email: 'admin@thebunker.com' });
    if (existingAdmin) {
      console.log('⚠️  Un admin existe déjà avec cet email');
      process.exit(0);
    }

    // Créer l'admin
    const hashedPassword = await bcrypt.hash('admin123', 10);
    const admin = await User.create({
      username: 'admin',
      email: 'admin@thebunker.com',
      password: hashedPassword,
      role: 'ADMIN'
    });

    console.log('✅ Compte admin créé avec succès !');
    console.log('📧 Email: admin@thebunker.com');
    console.log('🔑 Password: admin123');
    console.log('');
    console.log('⚠️  IMPORTANT: Changez ce mot de passe après la première connexion !');

    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur:', error.message);
    process.exit(1);
  }
}

createAdmin();
