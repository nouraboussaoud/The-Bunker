const Tournament = require('../models/Tournament.model');
const Match = require('../models/Match.model');
const User = require('../models/User.model');
const Group = require('../models/Group.model');
const Notification = require('../models/Notification.model');

// Generate bracket from group stage (2 best players from each group)
async function generateBracketFromGroups(tournamentId) {
  const tournament = await Tournament.findById(tournamentId)
    .populate({
      path: 'groups',
      populate: {
        path: 'leaderboard.player',
        select: 'username email avatar'
      }
    });

  if (!tournament) {
    throw new Error('Tournoi non trouvé');
  }

  // Vérifier que le tournoi a des groupes
  if (!tournament.groups || tournament.groups.length === 0) {
    throw new Error('Le tournoi n\'a pas de groupes');
  }

  // Vérifier que le tournoi n'a pas déjà de bracket
  if (tournament.brackets && tournament.brackets.length > 0) {
    throw new Error('Le bracket a déjà été généré pour ce tournoi');
  }

  // Vérifier que tous les matchs de groupe sont terminés
  for (const group of tournament.groups) {
    const groupMatches = await Match.find({ 
      group: group._id,
      status: { $ne: 'COMPLETED' }
    });
    
    if (groupMatches.length > 0) {
      throw new Error('Tous les matchs de groupe doivent être terminés avant de générer le bracket');
    }
  }

  // Extraire les 2 premiers de chaque groupe
  const qualifiedPlayers = [];
  
  for (const group of tournament.groups) {
    // Calculer et trier le leaderboard
    const leaderboard = await group.calculateLeaderboard();
    
    // Le leaderboard est déjà trié (position 1 = premier, position 2 = deuxième)
    if (!leaderboard || leaderboard.length < 2) {
      throw new Error(`Le groupe ${group.groupName} n'a pas assez de joueurs qualifiés`);
    }
    
    qualifiedPlayers.push({
      groupName: group.groupName,
      first: leaderboard[0].player,
      second: leaderboard[1].player
    });
  }

  // Vérifier qu'on a bien 4 groupes (A, B, C, D)
  if (qualifiedPlayers.length !== 4) {
    throw new Error('Le système nécessite exactement 4 groupes pour le bracket');
  }

  // Organiser les groupes A, B, C, D
  const groups = {};
  qualifiedPlayers.forEach(q => {
    // Extraire la lettre du nom du groupe (ex: "Groupe A" -> "A")
    const match = q.groupName.match(/[A-D]/i);
    if (match) {
      const letter = match[0].toUpperCase();
      groups[letter] = q;
    }
  });

  // Vérifier que tous les groupes A, B, C, D sont présents
  if (!groups['A'] || !groups['B'] || !groups['C'] || !groups['D']) {
    throw new Error(`Tous les groupes A, B, C, D doivent être présents. Groupes trouvés: ${Object.keys(groups).join(', ')}`);
  }

  // Créer les demi-finales selon le schéma :
  // Semi 1: 1er A vs 2e B
  // Semi 2: 2e A vs 1er B
  // Semi 3: 1er C vs 2e D
  // Semi 4: 2e C vs 1er D

  const semifinals = [];
  
  // Semi 1: 1er A vs 2e B
  const semi1 = await Match.create({
    tournament: tournament._id,
    phase: 'SEMIFINAL',
    matchNumber: 1,
    player1: {
      user: groups['A'].first._id,
      score: null,
      isWinner: false
    },
    player2: {
      user: groups['B'].second._id,
      score: null,
      isWinner: false
    },
    status: 'PENDING',
    scheduledTime: new Date()
  });
  semifinals.push(semi1._id);

  // Semi 2: 2e A vs 1er B
  const semi2 = await Match.create({
    tournament: tournament._id,
    phase: 'SEMIFINAL',
    matchNumber: 2,
    player1: {
      user: groups['A'].second._id,
      score: null,
      isWinner: false
    },
    player2: {
      user: groups['B'].first._id,
      score: null,
      isWinner: false
    },
    status: 'PENDING',
    scheduledTime: new Date()
  });
  semifinals.push(semi2._id);

  // Semi 3: 1er C vs 2e D
  const semi3 = await Match.create({
    tournament: tournament._id,
    phase: 'SEMIFINAL',
    matchNumber: 3,
    player1: {
      user: groups['C'].first._id,
      score: null,
      isWinner: false
    },
    player2: {
      user: groups['D'].second._id,
      score: null,
      isWinner: false
    },
    status: 'PENDING',
    scheduledTime: new Date()
  });
  semifinals.push(semi3._id);

  // Semi 4: 2e C vs 1er D
  const semi4 = await Match.create({
    tournament: tournament._id,
    phase: 'SEMIFINAL',
    matchNumber: 4,
    player1: {
      user: groups['C'].second._id,
      score: null,
      isWinner: false
    },
    player2: {
      user: groups['D'].first._id,
      score: null,
      isWinner: false
    },
    status: 'PENDING',
    scheduledTime: new Date()
  });
  semifinals.push(semi4._id);

  // Créer les finales (vides pour l'instant, seront remplies après les semis)
  const finals = [];
  
  // Finale 1: Gagnant Semi1 vs Gagnant Semi2
  const final1 = await Match.create({
    tournament: tournament._id,
    phase: 'FINAL',
    matchNumber: 1,
    player1: { user: null, score: null, isWinner: false },
    player2: { user: null, score: null, isWinner: false },
    status: 'LOCKED',
    scheduledTime: null
  });
  finals.push(final1._id);

  // Finale 2: Gagnant Semi3 vs Gagnant Semi4
  const final2 = await Match.create({
    tournament: tournament._id,
    phase: 'FINAL',
    matchNumber: 2,
    player1: { user: null, score: null, isWinner: false },
    player2: { user: null, score: null, isWinner: false },
    status: 'LOCKED',
    scheduledTime: null
  });
  finals.push(final2._id);

  // Sauvegarder le bracket dans le tournoi
  tournament.brackets = [
    { round: 'SEMIFINAL', matches: semifinals },
    { round: 'FINAL', matches: finals }
  ];
  tournament.status = 'IN_PROGRESS';
  await tournament.save();

  // Envoyer des notifications aux joueurs qualifiés
  const allQualified = qualifiedPlayers.flatMap(q => [q.first._id, q.second._id]);
  const notificationPromises = allQualified.map(playerId => {
    return Notification.create({
      user: playerId,
      type: 'TOURNAMENT_BRACKET_READY',
      title: 'Bracket Généré! 🏆',
      message: `Les phases finales de "${tournament.name}" ont commencé. Consultez vos matchs!`,
      link: `/tournaments/${tournament._id}/bracket`
    });
  });

  await Promise.all(notificationPromises);

  return tournament;
}

// Internal function to generate bracket (can be called from other controllers)
async function generateBracketInternal(tournamentId) {
  const tournament = await Tournament.findById(tournamentId)
    .populate('participants.user', 'username email avatar');

  if (!tournament) {
    throw new Error('Tournoi non trouvé');
  }

  // Vérifier que le tournoi n'a pas déjà de bracket
  if (tournament.brackets && tournament.brackets.length > 0) {
    throw new Error('Le bracket a déjà été généré pour ce tournoi');
  }

  // Vérifier qu'il y a assez de participants
  const participants = tournament.participants.filter(p => !p.eliminated);
  if (participants.length < 2) {
    throw new Error('Pas assez de participants pour générer un bracket');
  }

  // Déterminer le nombre de participants (doit être une puissance de 2)
  const participantCount = participants.length;
  const powerOf2 = Math.pow(2, Math.ceil(Math.log2(participantCount)));
  
  // Mélanger les participants aléatoirement
  const shuffledParticipants = [...participants].sort(() => Math.random() - 0.5);
  
  // Assigner les seeds
  shuffledParticipants.forEach((participant, index) => {
    participant.seed = index + 1;
  });

  // Déterminer le round de départ
  let startRound = 'FINAL';
  if (powerOf2 >= 16) startRound = 'ROUND_OF_16';
  else if (powerOf2 >= 8) startRound = 'QUARTER_FINALS';
  else if (powerOf2 >= 4) startRound = 'SEMI_FINALS';
  else startRound = 'FINAL';

  // Créer les matches du premier round
  const firstRoundMatches = [];
  const bracket = [];

  // Round de départ
  const firstRoundSize = powerOf2 / 2;
  
  for (let i = 0; i < firstRoundSize; i++) {
    const player1 = shuffledParticipants[i * 2];
    const player2 = shuffledParticipants[i * 2 + 1];

    // Si un joueur manque, l'autre passe automatiquement (bye)
    if (!player1 || !player2) {
      const winner = player1 || player2;
      if (winner) {
        firstRoundMatches.push({ winner: winner.user._id, isBye: true });
      }
      continue;
    }

    const match = await Match.create({
      tournament: tournament._id,
      phase: startRound,
      matchNumber: i + 1,
      player1: {
        user: player1.user._id,
        score: null,
        isWinner: false
      },
      player2: {
        user: player2.user._id,
        score: null,
        isWinner: false
      },
      status: 'PENDING',
      scheduledTime: tournament.startDate
    });

    firstRoundMatches.push(match._id);
  }

  bracket.push({
    round: startRound,
    matches: firstRoundMatches
  });

  // Créer les rounds suivants (vides pour l'instant)
  const rounds = ['ROUND_OF_16', 'QUARTER_FINALS', 'SEMI_FINALS', 'FINAL'];
  const currentRoundIndex = rounds.indexOf(startRound);
  
  for (let i = currentRoundIndex + 1; i < rounds.length; i++) {
    const round = rounds[i];
    const matchCount = Math.pow(2, rounds.length - i - 1);
    
    const roundMatches = [];
    for (let j = 0; j < matchCount; j++) {
      const match = await Match.create({
        tournament: tournament._id,
        phase: round,
        matchNumber: j + 1,
        player1: { user: null, score: null, isWinner: false },
        player2: { user: null, score: null, isWinner: false },
        status: 'LOCKED',
        scheduledTime: null
      });
      roundMatches.push(match._id);
    }
    
    bracket.push({
      round: round,
      matches: roundMatches
    });
  }

  // Sauvegarder le bracket dans le tournoi
  tournament.brackets = bracket;
  tournament.status = 'IN_PROGRESS';
  await tournament.save();

  // Envoyer des notifications aux participants
  const notificationPromises = participants.map(participant => {
    return Notification.create({
      user: participant.user._id,
      type: 'TOURNAMENT_START',
      title: 'Tournoi Commencé!',
      message: `Le bracket pour "${tournament.name}" a été généré. Consultez vos matches!`,
      link: `/tournaments/${tournament._id}`
    });
  });

  await Promise.all(notificationPromises);

  return tournament;
}

// @desc    Generate bracket from group stage
// @route   POST /api/brackets/:id/bracket/generate-from-groups
// @access  Private (Admin)
exports.generateBracketFromGroups = async (req, res) => {
  try {
    const { id } = req.params;
    
    await generateBracketFromGroups(id);

    // Récupérer le tournoi mis à jour
    const updatedTournament = await Tournament.findById(id)
      .populate({
        path: 'groups',
        populate: {
          path: 'leaderboard.player',
          select: 'username email avatar'
        }
      })
      .populate({
        path: 'brackets.matches',
        populate: [
          { path: 'player1.user', select: 'username avatar email' },
          { path: 'player2.user', select: 'username avatar email' }
        ]
      });

    res.status(200).json({
      success: true,
      message: 'Bracket généré avec succès depuis les groupes',
      data: updatedTournament
    });

  } catch (error) {
    console.error('Generate bracket from groups error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la génération du bracket',
      error: error.message
    });
  }
};

// @desc    Generate bracket for tournament (Single Elimination)
// @route   POST /api/brackets/:id/bracket/generate
// @access  Private (Admin)
exports.generateBracket = async (req, res) => {
  try {
    const { id } = req.params;
    
    await generateBracketInternal(id);

    // Récupérer le tournoi mis à jour
    const updatedTournament = await Tournament.findById(id)
      .populate('participants.user', 'username email avatar')
      .populate({
        path: 'brackets.matches',
        populate: [
          { path: 'player1.user', select: 'username avatar email' },
          { path: 'player2.user', select: 'username avatar email' }
        ]
      });

    res.status(200).json({
      success: true,
      message: 'Bracket généré avec succès',
      data: updatedTournament
    });

  } catch (error) {
    console.error('Generate bracket error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la génération du bracket',
      error: error.message
    });
  }
};

// @desc    Update match result and advance winner to next round
// @route   PUT /api/brackets/:id/bracket/match/:matchId
// @access  Private (Admin)
exports.updateBracketMatch = async (req, res) => {
  try {
    const { id, matchId } = req.params;
    const { score1, score2 } = req.body;

    if (score1 === undefined || score2 === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Les scores sont requis'
      });
    }

    const tournament = await Tournament.findById(id);
    const match = await Match.findById(matchId);

    if (!tournament || !match) {
      return res.status(404).json({
        success: false,
        message: 'Tournoi ou match non trouvé'
      });
    }

    if (match.status === 'COMPLETED') {
      return res.status(400).json({
        success: false,
        message: 'Ce match est déjà terminé'
      });
    }

    // Mettre à jour les scores
    match.player1.score = score1;
    match.player2.score = score2;
    match.status = 'COMPLETED';
    match.completedAt = new Date();

    // Déterminer le gagnant
    if (score1 > score2) {
      match.player1.isWinner = true;
      match.player2.isWinner = false;
      match.isDraw = false;
    } else if (score2 > score1) {
      match.player1.isWinner = false;
      match.player2.isWinner = true;
      match.isDraw = false;
    } else {
      // En cas d'égalité, on doit avoir un système de départage
      return res.status(400).json({
        success: false,
        message: 'Les égalités ne sont pas autorisées en élimination directe'
      });
    }

    await match.save();

    // Avancer le gagnant au prochain round
    const winnerId = match.player1.isWinner ? match.player1.user : match.player2.user;
    
    if (match.phase === 'SEMIFINAL') {
      await advanceFromSemifinal(tournament, match, winnerId);
    } else {
      await advanceWinner(tournament, match, winnerId);
    }

    // Vérifier si toutes les finales sont terminées
    if (match.phase === 'FINAL') {
      const finalBracket = tournament.brackets.find(b => b.round === 'FINAL');
      if (finalBracket) {
        const allFinals = await Match.find({ _id: { $in: finalBracket.matches } });
        const allFinalsCompleted = allFinals.every(m => m.status === 'COMPLETED');
        
        if (allFinalsCompleted) {
          // Les 2 finales sont terminées, déterminer le champion global
          const winners = allFinals.filter(m => m.player1.isWinner || m.player2.isWinner);
          
          // Le tournoi est terminé
          tournament.status = 'COMPLETED';
          
          // Optionnel : définir un gagnant si vous voulez un champion unique
          // Pour l'instant, on laisse 2 gagnants (un pour chaque finale)
          
          await tournament.save();
          
          // Notifier tous les gagnants
          for (const winnerMatch of allFinals) {
            const finalWinnerId = winnerMatch.player1.isWinner ? winnerMatch.player1.user : winnerMatch.player2.user;
            await Notification.create({
              user: finalWinnerId,
              type: 'TOURNAMENT_WON',
              title: 'Félicitations! 🏆',
              message: `Vous avez remporté une finale du tournoi "${tournament.name}"!`,
              link: `/tournaments/${tournament._id}/bracket`
            });
          }
        }
      }
    }

    // Récupérer le tournoi mis à jour
    const updatedTournament = await Tournament.findById(id)
      .populate('participants.user', 'username email avatar')
      .populate('winner', 'username email avatar')
      .populate({
        path: 'brackets.matches',
        populate: [
          { path: 'player1.user', select: 'username avatar email' },
          { path: 'player2.user', select: 'username avatar email' }
        ]
      });

    res.status(200).json({
      success: true,
      message: 'Match mis à jour avec succès',
      data: updatedTournament
    });

  } catch (error) {
    console.error('Update bracket match error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du match',
      error: error.message
    });
  }
};

// Helper function to advance from semifinal to final
async function advanceFromSemifinal(tournament, semifinalMatch, winnerId) {
  const semifinalBracket = tournament.brackets.find(b => b.round === 'SEMIFINAL');
  const finalBracket = tournament.brackets.find(b => b.round === 'FINAL');

  if (!semifinalBracket || !finalBracket) {
    console.error('Brackets not found');
    return;
  }

  // Déterminer quelle finale recevoir ce gagnant
  // Semi 1 & Semi 2 -> Final 1
  // Semi 3 & Semi 4 -> Final 2
  const matchNumber = semifinalMatch.matchNumber;
  let targetFinalIndex, targetPosition;

  if (matchNumber === 1 || matchNumber === 2) {
    // Gagnants vont à la Finale 1
    targetFinalIndex = 0;
    targetPosition = matchNumber === 1 ? 'player1' : 'player2';
  } else if (matchNumber === 3 || matchNumber === 4) {
    // Gagnants vont à la Finale 2
    targetFinalIndex = 1;
    targetPosition = matchNumber === 3 ? 'player1' : 'player2';
  }

  // Mettre à jour la finale correspondante
  const finalMatchId = finalBracket.matches[targetFinalIndex];
  const finalMatch = await Match.findById(finalMatchId);

  if (finalMatch) {
    finalMatch[targetPosition].user = winnerId;
    
    // Vérifier si les deux joueurs sont assignés pour débloquer le match
    if (finalMatch.player1.user && finalMatch.player2.user) {
      finalMatch.status = 'PENDING';
      finalMatch.scheduledTime = new Date();
    }
    
    await finalMatch.save();
  }
}

// Helper function to advance winner to next round
async function advanceWinner(tournament, currentMatch, winnerId) {
  const rounds = ['ROUND_OF_16', 'QUARTER_FINALS', 'SEMI_FINALS', 'FINAL'];
  const currentRoundIndex = rounds.indexOf(currentMatch.phase);

  if (currentRoundIndex === -1 || currentRoundIndex === rounds.length - 1) {
    // C'est la finale, pas de round suivant
    return;
  }

  // Trouver le prochain round
  const nextRound = rounds[currentRoundIndex + 1];
  const nextBracket = tournament.brackets.find(b => b.round === nextRound);

  if (!nextBracket) {
    console.error('Next bracket not found');
    return;
  }

  // Déterminer quelle position dans le match suivant
  const currentBracket = tournament.brackets.find(b => b.round === currentMatch.phase);
  const matchIndexInBracket = currentBracket.matches.findIndex(m => m.toString() === currentMatch._id.toString());
  const nextMatchIndex = Math.floor(matchIndexInBracket / 2);

  // Récupérer le match suivant
  const nextMatchId = nextBracket.matches[nextMatchIndex];
  const nextMatch = await Match.findById(nextMatchId);

  if (!nextMatch) {
    console.error('Next match not found');
    return;
  }

  // Placer le gagnant dans le bon slot
  if (matchIndexInBracket % 2 === 0) {
    // Premier match de la paire -> player1 du match suivant
    nextMatch.player1.user = winnerId;
  } else {
    // Deuxième match de la paire -> player2 du match suivant
    nextMatch.player2.user = winnerId;
  }

  // Si les deux joueurs sont définis, débloquer le match
  if (nextMatch.player1.user && nextMatch.player2.user) {
    nextMatch.status = 'PENDING';
    
    // Notifier les joueurs
    await Notification.create({
      user: nextMatch.player1.user,
      type: 'MATCH_READY',
      title: 'Nouveau Match!',
      message: `Votre match de ${nextRound.replace(/_/g, ' ')} est prêt!`,
      link: `/tournaments/${tournament._id}`
    });

    await Notification.create({
      user: nextMatch.player2.user,
      type: 'MATCH_READY',
      title: 'Nouveau Match!',
      message: `Votre match de ${nextRound.replace(/_/g, ' ')} est prêt!`,
      link: `/tournaments/${tournament._id}`
    });
  }

  await nextMatch.save();
}

// @desc    Get bracket for tournament
// @route   GET /api/brackets/:id/bracket
// @access  Public
exports.getBracket = async (req, res) => {
  try {
    const { id } = req.params;

    const tournament = await Tournament.findById(id)
      .populate('participants.user', 'username email avatar')
      .populate('winner', 'username email avatar')
      .populate({
        path: 'brackets.matches',
        populate: [
          { path: 'player1.user', select: 'username avatar email' },
          { path: 'player2.user', select: 'username avatar email' }
        ]
      });

    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournoi non trouvé'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        brackets: tournament.brackets,
        winner: tournament.winner,
        status: tournament.status
      }
    });

  } catch (error) {
    console.error('Get bracket error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du bracket',
      error: error.message
    });
  }
};

// @desc    Get all pending matches for a tournament (for admin to fill scores)
// @route   GET /api/brackets/:id/pending-matches
// @access  Private (Admin)
exports.getPendingMatches = async (req, res) => {
  try {
    const { id } = req.params;

    const tournament = await Tournament.findById(id)
      .populate({
        path: 'brackets.matches',
        populate: [
          { path: 'player1.user', select: 'username email avatar' },
          { path: 'player2.user', select: 'username email avatar' }
        ]
      });

    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournoi non trouvé'
      });
    }

    // Collecter tous les matches PENDING
    const pendingMatches = [];
    if (tournament.brackets) {
      tournament.brackets.forEach(bracket => {
        bracket.matches.forEach(match => {
          if (match.status === 'PENDING') {
            pendingMatches.push({
              _id: match._id,
              round: bracket.round,
              matchNumber: match.matchNumber,
              player1: match.player1?.user || null,
              player2: match.player2?.user || null,
              status: match.status
            });
          }
        });
      });
    }

    res.status(200).json({
      success: true,
      data: {
        tournamentId: tournament._id,
        tournamentName: tournament.name,
        pendingMatches,
        totalPending: pendingMatches.length
      }
    });

  } catch (error) {
    console.error('Get pending matches error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des matches en attente',
      error: error.message
    });
  }
};

// Export the internal functions for use in other controllers
exports.generateBracketInternal = generateBracketInternal;
exports.generateBracketFromGroupsInternal = generateBracketFromGroups;
