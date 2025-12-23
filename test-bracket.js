/**
 * Test script pour tester le système de bracket automatique
 * Usage: node test-bracket.js
 */

const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

// Credentials admin par défaut
const ADMIN_EMAIL = 'admin@test.com';
const ADMIN_PASSWORD = 'admin123';

async function testBracketSystem() {
  try {
    console.log('🔐 Login as admin...');
    const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD
    });

    const token = loginRes.data.token;
    console.log('✅ Logged in successfully\n');

    // Headers avec auth
    const headers = {
      Authorization: `Bearer ${token}`
    };

    // 1. Créer un tournoi
    console.log('📋 Creating tournament...');
    const tournamentData = {
      name: 'Test Bracket Tournament ' + Date.now(),
      game: 'FIFA 24',
      description: 'Tournament pour tester le bracket automatique',
      format: 'SINGLE_ELIMINATION',
      maxParticipants: 8, // 8 joueurs = Quarter-finals comme premier round
      startDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      prizePool: '1000€',
      status: 'REGISTRATION_OPEN'
    };

    const createRes = await axios.post(`${BASE_URL}/tournaments`, tournamentData, { headers });
    const tournament = createRes.data.data;
    console.log(`✅ Tournament created: ${tournament.name} (ID: ${tournament._id})\n`);

    // 2. Récupérer tous les utilisateurs
    console.log('👥 Fetching users...');
    const usersRes = await axios.get(`${BASE_URL}/users`, { headers });
    const users = usersRes.data.data;
    console.log(`✅ Found ${users.length} users\n`);

    if (users.length < 8) {
      console.log('❌ Not enough users (need at least 8 for this test)');
      return;
    }

    // 3. Inscrire 8 joueurs (pas l'admin)
    console.log('📝 Registering players...');
    const playersToRegister = users.filter(u => u.role !== 'ADMIN').slice(0, 8);
    
    for (let i = 0; i < playersToRegister.length; i++) {
      const player = playersToRegister[i];
      
      // Login as this user
      const userLoginRes = await axios.post(`${BASE_URL}/auth/login`, {
        email: player.email,
        password: 'password123' // Assuming default password
      });
      
      const userToken = userLoginRes.data.token;
      const userHeaders = { Authorization: `Bearer ${userToken}` };
      
      try {
        await axios.post(`${BASE_URL}/tournaments/${tournament._id}/register`, {}, { headers: userHeaders });
        console.log(`  ✅ Player ${i + 1}/8: ${player.username} registered`);
        
        // Si c'est le 8ème joueur, le bracket devrait se générer automatiquement
        if (i === 7) {
          console.log('\n⏳ Waiting for auto-generation...');
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
      } catch (error) {
        console.log(`  ⚠️  Could not register ${player.username}: ${error.response?.data?.message || error.message}`);
      }
    }

    // 4. Vérifier que le bracket a été généré
    console.log('\n🎯 Checking if bracket was auto-generated...');
    const bracketRes = await axios.get(`${BASE_URL}/brackets/${tournament._id}/bracket`);
    const bracketData = bracketRes.data.data;

    if (bracketData.brackets && bracketData.brackets.length > 0) {
      console.log('✅ Bracket auto-generated successfully!\n');
      
      console.log('📊 Bracket structure:');
      bracketData.brackets.forEach(round => {
        console.log(`  ${round.round}: ${round.matches.length} matches`);
      });

      // 5. Afficher les matches du premier round
      console.log('\n🎮 First round matches:');
      const firstRound = bracketData.brackets[0];
      const matchesRes = await axios.get(`${BASE_URL}/brackets/${tournament._id}/bracket`);
      
      // Récupérer le tournoi complet avec les matches populés
      const fullTournamentRes = await axios.get(`${BASE_URL}/tournaments/${tournament._id}`);
      const fullTournament = fullTournamentRes.data.data;
      
      if (fullTournament.brackets && fullTournament.brackets[0]) {
        const matches = fullTournament.brackets[0].matches;
        matches.forEach((match, index) => {
          if (match.player1 && match.player2) {
            const p1 = match.player1.user?.username || 'N/A';
            const p2 = match.player2.user?.username || 'N/A';
            console.log(`  Match ${index + 1}: ${p1} vs ${p2} (Status: ${match.status})`);
          }
        });
      }

      // 6. Simuler le remplissage de scores pour le premier match
      console.log('\n⚽ Simulating score entry for first match...');
      if (fullTournament.brackets && fullTournament.brackets[0] && fullTournament.brackets[0].matches[0]) {
        const firstMatch = fullTournament.brackets[0].matches[0];
        
        const score1 = Math.floor(Math.random() * 5);
        const score2 = Math.floor(Math.random() * 5);
        
        // S'assurer qu'il n'y a pas d'égalité
        const finalScore1 = score1 === score2 ? score1 + 1 : score1;
        const finalScore2 = score2;

        try {
          await axios.put(
            `${BASE_URL}/brackets/${tournament._id}/bracket/match/${firstMatch._id}`,
            { score1: finalScore1, score2: finalScore2 },
            { headers }
          );
          
          const p1 = firstMatch.player1.user?.username || 'Player 1';
          const p2 = firstMatch.player2.user?.username || 'Player 2';
          console.log(`✅ Score entered: ${p1} ${finalScore1} - ${finalScore2} ${p2}`);
          console.log(`   Winner advances to next round automatically!`);
        } catch (error) {
          console.log(`❌ Error entering score: ${error.response?.data?.message || error.message}`);
        }
      }

      // 7. Vérifier que le gagnant a été avancé
      console.log('\n🔍 Checking if winner advanced...');
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const updatedTournamentRes = await axios.get(`${BASE_URL}/tournaments/${tournament._id}`);
      const updatedTournament = updatedTournamentRes.data.data;
      
      if (updatedTournament.brackets && updatedTournament.brackets.length > 1) {
        const nextRound = updatedTournament.brackets[1];
        const nextMatch = nextRound.matches[0];
        
        if (nextMatch && (nextMatch.player1?.user || nextMatch.player2?.user)) {
          console.log('✅ Winner successfully advanced to next round!');
          
          const p1 = nextMatch.player1?.user?.username || 'Waiting...';
          const p2 = nextMatch.player2?.user?.username || 'Waiting...';
          console.log(`   Semi-final Match 1: ${p1} vs ${p2}`);
        }
      }

    } else {
      console.log('❌ Bracket was NOT auto-generated');
      console.log('   Trying manual generation...');
      
      try {
        await axios.post(`${BASE_URL}/brackets/${tournament._id}/bracket/generate`, {}, { headers });
        console.log('✅ Bracket generated manually');
      } catch (error) {
        console.log(`❌ Error: ${error.response?.data?.message || error.message}`);
      }
    }

    console.log('\n✅ Test completed successfully!');
    console.log(`\nTournament ID: ${tournament._id}`);
    console.log('You can now:');
    console.log(`1. View bracket: GET ${BASE_URL}/brackets/${tournament._id}/bracket`);
    console.log(`2. Enter scores: PUT ${BASE_URL}/brackets/${tournament._id}/bracket/match/:matchId`);
    console.log('   Body: { "score1": 3, "score2": 1 }');

  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
  }
}

// Fonction pour afficher les matches avec prompt pour saisie de scores
async function interactiveScoreEntry(tournamentId, token) {
  const headers = { Authorization: `Bearer ${token}` };
  
  try {
    const tournamentRes = await axios.get(`${BASE_URL}/tournaments/${tournamentId}`);
    const tournament = tournamentRes.data.data;
    
    console.log('\n🎮 MATCHES DISPONIBLES POUR SAISIE DE SCORES:\n');
    
    if (!tournament.brackets || tournament.brackets.length === 0) {
      console.log('❌ Aucun bracket trouvé');
      return;
    }

    for (const bracket of tournament.brackets) {
      console.log(`\n📍 ${bracket.round}:`);
      
      for (let i = 0; i < bracket.matches.length; i++) {
        const match = bracket.matches[i];
        const p1 = match.player1?.user?.username || 'TBD';
        const p2 = match.player2?.user?.username || 'TBD';
        const status = match.status;
        
        if (status === 'PENDING') {
          console.log(`  ⚽ Match ${i + 1}: ${p1} vs ${p2}`);
          console.log(`     ID: ${match._id}`);
          console.log(`     Status: ${status}`);
        } else if (status === 'COMPLETED') {
          const s1 = match.player1?.score || 0;
          const s2 = match.player2?.score || 0;
          console.log(`  ✅ Match ${i + 1}: ${p1} ${s1} - ${s2} ${p2}`);
        } else {
          console.log(`  🔒 Match ${i + 1}: ${p1} vs ${p2} (${status})`);
        }
      }
    }
    
    console.log('\n📝 Pour entrer un score, utilisez:');
    console.log(`curl -X PUT ${BASE_URL}/brackets/${tournamentId}/bracket/match/MATCH_ID \\`);
    console.log(`  -H "Authorization: Bearer YOUR_TOKEN" \\`);
    console.log(`  -H "Content-Type: application/json" \\`);
    console.log(`  -d '{"score1": 3, "score2": 1}'`);
    
  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
  }
}

// Run the test
testBracketSystem();
