const mongoose = require('mongoose');
const Tournament = require('./models/Tournament.model');
const User = require('./models/User.model');

const MONGODB_URI = 'mongodb://localhost:27017/the_bunker';

async function setupTestTournament() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Find or create test users
    const usernames = ['Player1', 'Player2', 'Player3', 'Player4', 'Player5', 'Player6', 'Player7', 'Player8'];
    const users = [];

    for (const username of usernames) {
      let user = await User.findOne({ username });
      
      if (!user) {
        user = await User.create({
          username,
          email: `${username.toLowerCase()}@test.com`,
          password: 'password123',
          role: 'USER'
        });
        console.log(`Created user: ${username}`);
      } else {
        console.log(`Found existing user: ${username}`);
      }
      
      users.push(user);
    }

    // Find admin user
    let admin = await User.findOne({ role: 'ADMIN' });
    
    if (!admin) {
      admin = await User.create({
        username: 'admin',
        email: 'admin@test.com',
        password: 'admin123',
        role: 'ADMIN'
      });
      console.log('Created admin user');
    }

    // Create tournament
    const tournament = await Tournament.create({
      name: 'Test Tournament',
      game: 'FIFA 24',
      description: 'Test tournament for group generation',
      format: 'GROUP_STAGE',
      maxParticipants: 16,
      participantsPerGroup: 4,
      startDate: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
      endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // Next week
      status: 'REGISTRATION_OPEN',
      prizePool: '1000 DT',
      createdBy: admin._id,
      participants: users.map(user => ({
        user: user._id,
        registeredAt: new Date(),
        eliminated: false
      }))
    });

    console.log('\n✅ Tournament created successfully!');
    console.log('Tournament ID:', tournament._id);
    console.log('Tournament Name:', tournament.name);
    console.log('Participants:', tournament.participants.length);
    console.log('\nYou can now generate groups for this tournament at:');
    console.log(`http://localhost:5173/admin/tournaments/${tournament._id}/draw`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

setupTestTournament();
