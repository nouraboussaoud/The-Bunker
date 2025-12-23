/**
 * Test script pour créer un match manuel
 * Usage: node test-manual-match.js
 */

const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

// Credentials admin par défaut
const ADMIN_EMAIL = 'admin@test.com';
const ADMIN_PASSWORD = 'admin123';

async function testManualMatchCreation() {
  try {
    console.log('🔐 Login as admin...');
    const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD
    });

    const token = loginRes.data.token;
    console.log('✅ Logged in successfully');

    // Headers avec auth
    const headers = {
      Authorization: `Bearer ${token}`
    };

    // 1. Récupérer les tournois
    console.log('\n📋 Fetching tournaments...');
    const tournamentsRes = await axios.get(`${BASE_URL}/tournaments`, { headers });
    const tournaments = tournamentsRes.data.data;
    
    if (tournaments.length === 0) {
      console.log('❌ No tournaments found');
      return;
    }

    const tournament = tournaments[0];
    console.log(`✅ Found tournament: ${tournament.name} (ID: ${tournament._id})`);

    // 2. Récupérer les détails du tournoi avec les groupes
    console.log('\n📋 Fetching tournament details...');
    const tournamentRes = await axios.get(`${BASE_URL}/tournaments/${tournament._id}`, { headers });
    const groups = tournamentRes.data.data.groups;

    if (!groups || groups.length === 0) {
      console.log('❌ No groups found');
      return;
    }

    const group = groups[0];
    console.log(`✅ Found group: ${group.groupName} (ID: ${group._id})`);

    // 3. Récupérer les détails du groupe
    console.log('\n📋 Fetching group details...');
    const groupRes = await axios.get(`${BASE_URL}/groups/${group._id}`, { headers });
    const groupData = groupRes.data.data;
    
    console.log(`✅ Group has ${groupData.players.length} players:`);
    groupData.players.forEach((p, i) => {
      console.log(`   ${i + 1}. ${p.username} (ID: ${p._id})`);
    });

    if (groupData.players.length < 2) {
      console.log('❌ Need at least 2 players in group');
      return;
    }

    // 4. Créer un match manuel entre les 2 premiers joueurs
    const player1 = groupData.players[0];
    const player2 = groupData.players[1];

    console.log(`\n🎮 Creating match: ${player1.username} vs ${player2.username}`);
    
    const matchData = {
      player1: player1._id,
      player2: player2._id,
      scorePlayer1: 3,
      scorePlayer2: 1
    };

    console.log('   Scores:', `${player1.username}: ${matchData.scorePlayer1}, ${player2.username}: ${matchData.scorePlayer2}`);

    const createMatchRes = await axios.post(
      `${BASE_URL}/groups/${group._id}/matches/create`,
      matchData,
      { headers }
    );

    console.log('✅ Match created successfully!');
    console.log('\n📊 Updated Group:');
    console.log('   Matches:', createMatchRes.data.data.matches.length);
    console.log('\n   Leaderboard:');
    
    createMatchRes.data.data.leaderboard
      .sort((a, b) => b.PTS - a.PTS)
      .forEach((entry, i) => {
        console.log(`   ${i + 1}. ${entry.player.username} - MJ:${entry.MJ} V:${entry.V} N:${entry.N} D:${entry.D} BP:${entry.BP} BC:${entry.BC} Diff:${entry.Diff} PTS:${entry.PTS}`);
      });

    console.log('\n✨ Test completed successfully!');

  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
    if (error.response?.data?.error) {
      console.error('   Details:', error.response.data.error);
    }
  }
}

// Run test
testManualMatchCreation();
