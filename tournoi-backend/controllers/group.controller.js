const Tournament = require('../models/Tournament.model');
const Group = require('../models/Group.model');
const Match = require('../models/Match.model');
const User = require('../models/User.model');
const Notification = require('../models/Notification.model');
const { 
  canGenerateGroups, 
  canGenerateMatches, 
  validatePlayersPerGroup,
  errorResponse,
  successResponse 
} = require('../utils/validation');

// @desc    Generate groups for tournament with random player distribution
// @route   POST /api/tournaments/:id/groups/generate
// @access  Private (Admin)
exports.generateGroups = async (req, res) => {
  try {
    const { id } = req.params;
    const { playersPerGroup = 4 } = req.body;

    const tournament = await Tournament.findById(id)
      .populate('participants.user', 'username email avatar')
      .populate('groups');

    if (!tournament) {
      return res.status(404).json(errorResponse('Tournament not found', 404));
    }

    // Validate tournament can generate groups
    const validation = canGenerateGroups(tournament);
    if (!validation.canGenerate) {
      return res.status(400).json(errorResponse(validation.message));
    }

    // Get all participant IDs
    const playerIds = tournament.participants.map(p => p.user._id);

    // Validate players per group
    const playerValidation = validatePlayersPerGroup(playersPerGroup, playerIds.length);
    if (!playerValidation.valid) {
      return res.status(400).json(errorResponse(playerValidation.message));
    }

    // Shuffle players randomly using Fisher-Yates algorithm
    const shuffledPlayers = [...playerIds];
    for (let i = shuffledPlayers.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledPlayers[i], shuffledPlayers[j]] = [shuffledPlayers[j], shuffledPlayers[i]];
    }

    // Calculate number of groups
    const numberOfGroups = Math.ceil(shuffledPlayers.length / playersPerGroup);
    const groupNames = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

    // Create groups
    const createdGroups = [];
    for (let i = 0; i < numberOfGroups; i++) {
      const groupPlayers = shuffledPlayers.slice(
        i * playersPerGroup,
        (i + 1) * playersPerGroup
      );

      const group = await Group.create({
        tournament: tournament._id,
        groupName: `Group ${groupNames[i]}`,
        players: groupPlayers,
        status: 'PENDING'
      });

      // Initialize leaderboard
      group.initializeLeaderboard();
      await group.save();

      createdGroups.push(group._id);
    }

    // Update tournament with groups
    tournament.groups = createdGroups;
    tournament.status = 'IN_PROGRESS';
    await tournament.save();

    // Send notifications to all participants
    const notificationPromises = [];
    for (const participant of tournament.participants) {
      // Find which group this player is in
      const playerGroup = await Group.findOne({
        _id: { $in: createdGroups },
        players: participant.user._id
      });

      if (playerGroup) {
        const notification = Notification.create({
          user: participant.user._id,
          type: 'TOURNAMENT_START',
          title: 'Groupes Générés!',
          message: `Vous avez été assigné au ${playerGroup.groupName} pour le tournoi "${tournament.name}". Bonne chance!`,
          link: `/tournaments/${tournament._id}`
        });
        notificationPromises.push(notification);
      }
    }

    // Wait for all notifications to be created
    await Promise.all(notificationPromises);
    console.log(`[TOURNAMENT ${id}] Sent ${notificationPromises.length} group assignment notifications`);

    // Populate and return
    await tournament.populate({
      path: 'groups',
      populate: {
        path: 'players',
        select: 'username email avatar'
      }
    });

    console.log(`[TOURNAMENT ${id}] Generated ${numberOfGroups} groups with ${playersPerGroup} players each`);

    res.status(201).json(successResponse(
      tournament.groups,
      `${numberOfGroups} groups created successfully`
    ));
  } catch (error) {
    console.error('Generate groups error:', error);
    res.status(500).json(errorResponse('Error generating groups: ' + error.message, 500));
  }
};

// @desc    Generate round-robin matches for a group
// @route   POST /api/groups/:id/matches/generate
// @access  Private (Admin)
exports.generateGroupMatches = async (req, res) => {
  try {
    const { id } = req.params;

    const group = await Group.findById(id)
      .populate('players', 'username email avatar')
      .populate('tournament', 'name')
      .populate('matches');

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Initialize activePlayers on first round
    if (!group.activePlayers || group.activePlayers.length === 0) {
      group.activePlayers = group.players.map(p => p._id);
    }

    const currentRound = group.currentRound || 1;
    
    // Check if matches for this round already exist
    const existingRoundMatches = await Match.find({
      group: group._id,
      round: currentRound
    });
    
    if (existingRoundMatches.length > 0) {
      // Populate existing matches and return them
      await group.populate([
        { path: 'matches' },
        {
          path: 'matches',
          populate: [
            { path: 'player1.user', select: 'username email avatar' },
            { path: 'player2.user', select: 'username email avatar' }
          ]
        }
      ]);
      
      return res.status(200).json({
        success: true,
        message: 'Matches already generated for this round',
        data: group.matches
      });
    }

    // Determine which players are active for this round
    const activePlayers = await User.find({ _id: { $in: group.activePlayers } });
    
    if (activePlayers.length < 2) {
      // We have a winner!
      group.winner = activePlayers[0]._id;
      group.status = 'COMPLETED';
      await group.save();
      
      return res.status(200).json({
        success: true,
        message: 'Tournament completed! Winner determined.',
        data: { winner: activePlayers[0], group }
      });
    }

    const matches = [];
    let matchNumber = (group.matches?.length || 0) + 1;
    const notificationPromises = [];
    
    // Determine phase based on number of active players
    let phase = 'GROUP_STAGE';
    let roundName = `Tour ${currentRound}`;
    if (activePlayers.length === 2) {
      phase = 'FINAL';
      roundName = 'FINALE';
    } else if (activePlayers.length === 4) {
      phase = 'SEMIFINAL';
      roundName = 'DEMI-FINALE';
    }

    // Generate round-robin for active players: each player plays every other player once
    for (let i = 0; i < activePlayers.length; i++) {
      for (let j = i + 1; j < activePlayers.length; j++) {
        const match = await Match.create({
          tournament: group.tournament._id,
          group: group._id,
          phase: phase,
          matchNumber,
          round: currentRound,
          player1: {
            user: activePlayers[i]._id,
            score: null,
            isWinner: false
          },
          player2: {
            user: activePlayers[j]._id,
            score: null,
            isWinner: false
          },
          status: 'PENDING'
        });

        matches.push(match._id);
        matchNumber++;

        // Send notification to both players
        const notif1 = Notification.create({
          user: activePlayers[i]._id,
          type: 'MATCH_ASSIGNED',
          title: `Nouveau Match - ${roundName}!`,
          message: `Vous êtes assigné à un match contre ${activePlayers[j].username} dans ${group.groupName} (${roundName}).`,
          link: `/tournaments/${group.tournament._id}`
        });

        const notif2 = Notification.create({
          user: activePlayers[j]._id,
          type: 'MATCH_ASSIGNED',
          title: `Nouveau Match - ${roundName}!`,
          message: `Vous êtes assigné à un match contre ${activePlayers[i].username} dans ${group.groupName} (${roundName}).`,
          link: `/tournaments/${group.tournament._id}`
        });

        notificationPromises.push(notif1, notif2);
      }
    }

    // Wait for all notifications to be sent
    await Promise.all(notificationPromises);
    console.log(`[GROUP ${id}] Sent ${notificationPromises.length} match assignment notifications for ${roundName}`);

    // Update group with new matches using atomic operation
    const updatedGroup = await Group.findByIdAndUpdate(
      id,
      { 
        $push: { matches: { $each: matches } },
        $set: { status: 'IN_PROGRESS' }
      },
      { new: true }
    ).populate([
      { path: 'matches' },
      {
        path: 'matches',
        populate: [
          { path: 'player1.user', select: 'username email avatar' },
          { path: 'player2.user', select: 'username email avatar' }
        ]
      }
    ]);

    res.status(201).json({
      success: true,
      message: `${matches.length} matches generated for ${roundName || 'Round ' + currentRound}`,
      data: updatedGroup.matches
    });
  } catch (error) {
    console.error('Generate matches error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating matches',
      error: error.message
    });
  }
};

// @desc    Check if round is complete and advance to next round
// @route   POST /api/groups/:id/check-round
// @access  Private (Admin)
exports.checkAndAdvanceRound = async (req, res) => {
  try {
    const { id } = req.params;

    const group = await Group.findById(id)
      .populate('matches')
      .populate('activePlayers', 'username email avatar')
      .populate('leaderboard.player', 'username email avatar');

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    const currentRound = group.currentRound || 1;
    
    // Get matches for current round
    const roundMatches = await Match.find({
      _id: { $in: group.matches },
      round: currentRound
    });

    // Check if all matches of this round are completed
    const allCompleted = roundMatches.every(match => match.status === 'COMPLETED');

    if (!allCompleted) {
      return res.status(200).json({
        success: true,
        message: 'Round not yet completed',
        data: {
          roundComplete: false,
          currentRound,
          completedMatches: roundMatches.filter(m => m.status === 'COMPLETED').length,
          totalMatches: roundMatches.length
        }
      });
    }

    // Round is complete - calculate leaderboard and determine qualifiers
    await group.calculateLeaderboard();
    
    // Get top 2 players only (like real football tournaments)
    const sortedLeaderboard = [...group.leaderboard].sort((a, b) => {
      if (b.PTS !== a.PTS) return b.PTS - a.PTS;
      return b.Diff - a.Diff;
    });

    const numQualifiers = 2; // Always top 2 players advance
    const qualifiers = sortedLeaderboard.slice(0, numQualifiers).map(entry => entry.player);

    // Update group for next round
    group.activePlayers = qualifiers;
    group.currentRound = currentRound + 1;
    group.totalRounds = currentRound + 1;
    
    await group.save();

    // Send notifications to qualifiers
    const notificationPromises = qualifiers.map(playerId =>
      Notification.create({
        user: playerId,
        type: 'ROUND_ADVANCED',
        title: `Qualifié pour le Tour ${group.currentRound}!`,
        message: `Félicitations! Vous êtes qualifié pour le Tour ${group.currentRound} de ${group.groupName}.`,
        link: `/tournaments/${group.tournament}`
      })
    );

    await Promise.all(notificationPromises);
    console.log(`[GROUP ${id}] Round ${currentRound} completed. ${qualifiers.length} players advance to Round ${group.currentRound}`);

    res.status(200).json({
      success: true,
      message: `Round ${currentRound} completed! ${qualifiers.length} players advance.`,
      data: {
        roundComplete: true,
        completedRound: currentRound,
        nextRound: group.currentRound,
        qualifiers: qualifiers.length,
        group
      }
    });
  } catch (error) {
    console.error('Check round error:', error);
    res.status(500).json({
      success: false,
      message: 'Error checking round completion',
      error: error.message
    });
  }
};

// @desc    Get group leaderboard
// @route   GET /api/groups/:id/leaderboard
// @access  Public
exports.getGroupLeaderboard = async (req, res) => {
  try {
    const { id } = req.params;

    const group = await Group.findById(id)
      .populate('leaderboard.player', 'username email avatar stats')
      .populate('winner', 'username email avatar');

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Calculate and update leaderboard
    const leaderboard = await group.calculateLeaderboard();
    await group.save();

    res.status(200).json({
      success: true,
      data: {
        groupName: group.groupName,
        leaderboard: group.leaderboard,
        winner: group.winner,
        status: group.status
      }
    });
  } catch (error) {
    console.error('Get leaderboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching leaderboard',
      error: error.message
    });
  }
};

// @desc    Get group winner
// @route   GET /api/groups/:id/winner
// @access  Public
exports.getGroupWinner = async (req, res) => {
  try {
    const { id } = req.params;

    const group = await Group.findById(id)
      .populate('winner', 'username email avatar stats');

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    if (!group.winner) {
      // Calculate leaderboard to determine winner
      await group.calculateLeaderboard();
      await group.save();
    }

    res.status(200).json({
      success: true,
      data: {
        groupName: group.groupName,
        winner: group.winner
      }
    });
  } catch (error) {
    console.error('Get group winner error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching group winner',
      error: error.message
    });
  }
};

// @desc    Update group leaderboard after match result
// @route   POST /api/groups/:id/update-leaderboard
// @access  Private (used internally)
exports.updateGroupLeaderboard = async (groupId, matchId) => {
  try {
    const group = await Group.findById(groupId);
    const match = await Match.findById(matchId);

    if (!group || !match) {
      throw new Error('Group or Match not found');
    }

    // Extract player IDs and scores from the Match schema structure
    const player1Id = match.player1.user || match.player1;
    const player2Id = match.player2.user || match.player2;
    const score1 = match.player1.score;
    const score2 = match.player2.score;
    
    // Only update leaderboard if scores are set
    if (score1 === null || score1 === undefined || score2 === null || score2 === undefined) {
      console.log('[UPDATE LEADERBOARD] Scores not set, skipping leaderboard update');
      return group;
    }

    console.log('[UPDATE LEADERBOARD] Match:', {
      player1: player1Id,
      player2: player2Id,
      score1,
      score2
    });

    console.log('[UPDATE LEADERBOARD] Current leaderboard:', group.leaderboard.map(e => ({
      player: e.player.toString(),
      MJ: e.MJ,
      PTS: e.PTS
    })));

    // Find leaderboard entries for both players
    let player1Entry = group.leaderboard.find(
      entry => entry.player.toString() === player1Id.toString()
    );
    let player2Entry = group.leaderboard.find(
      entry => entry.player.toString() === player2Id.toString()
    );

    // If entries don't exist, create them
    if (!player1Entry) {
      console.log('[UPDATE LEADERBOARD] Creating entry for player1:', player1Id);
      group.leaderboard.push({
        player: player1Id,
        MJ: 0, V: 0, N: 0, D: 0, BP: 0, BC: 0, Diff: 0, PTS: 0
      });
      player1Entry = group.leaderboard[group.leaderboard.length - 1];
    }

    if (!player2Entry) {
      console.log('[UPDATE LEADERBOARD] Creating entry for player2:', player2Id);
      group.leaderboard.push({
        player: player2Id,
        MJ: 0, V: 0, N: 0, D: 0, BP: 0, BC: 0, Diff: 0, PTS: 0
      });
      player2Entry = group.leaderboard[group.leaderboard.length - 1];
    }

    // Update stats based on match result
    player1Entry.MJ++;
    player2Entry.MJ++;

    player1Entry.BP += score1;
    player1Entry.BC += score2;
    player2Entry.BP += score2;
    player2Entry.BC += score1;

    // Determine winner
    if (score1 > score2) {
      player1Entry.V++;
      player1Entry.PTS += 3;
      player2Entry.D++;
    } else if (score2 > score1) {
      player2Entry.V++;
      player2Entry.PTS += 3;
      player1Entry.D++;
    } else {
      // Draw
      player1Entry.N++;
      player2Entry.N++;
      player1Entry.PTS += 1;
      player2Entry.PTS += 1;
    }

    // Update goal difference
    player1Entry.Diff = player1Entry.BP - player1Entry.BC;
    player2Entry.Diff = player2Entry.BP - player2Entry.BC;

    console.log('[UPDATE LEADERBOARD] Updated stats:', {
      player1: { MJ: player1Entry.MJ, PTS: player1Entry.PTS },
      player2: { MJ: player2Entry.MJ, PTS: player2Entry.PTS }
    });

    // Save group
    await group.save();

    // Check if all matches are completed
    const allMatches = await Match.find({ group: groupId });
    const allCompleted = allMatches.every(m => m.status === 'COMPLETED');
    
    if (allCompleted) {
      group.status = 'COMPLETED';
      await group.save();
    }

    return group;
  } catch (error) {
    console.error('Update leaderboard error:', error);
    throw error;
  }
};

// @desc    Get group by ID with populated data
// @route   GET /api/groups/:id
// @access  Private (Admin)
exports.getGroupById = async (req, res) => {
  try {
    const { id } = req.params;

    const group = await Group.findById(id)
      .populate('players', 'username email avatar')
      .populate({
        path: 'matches',
        populate: [
          { path: 'player1.user', select: 'username email avatar' },
          { path: 'player2.user', select: 'username email avatar' }
        ]
      })
      .populate('leaderboard.player', 'username email avatar');

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Debug logs
    console.log('=== GROUP DATA DEBUG ===');
    console.log('Group ID:', group._id);
    console.log('Total matches:', group.matches?.length);
    if (group.matches?.length > 0) {
      const sampleMatch = group.matches[0];
      console.log('Sample match structure:', {
        id: sampleMatch._id,
        player1: sampleMatch.player1,
        player2: sampleMatch.player2,
        player1Type: typeof sampleMatch.player1,
        player2Type: typeof sampleMatch.player2
      });
    }
    console.log('========================');

    res.status(200).json({
      success: true,
      data: group
    });
  } catch (error) {
    console.error('Get group error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching group: ' + error.message
    });
  }
};

// @desc    Create manual match between two players with immediate scores
// @route   POST /api/groups/:id/matches/create
// @access  Private (Admin)
exports.createManualMatch = async (req, res) => {
  try {
    const { id } = req.params;
    const { player1, player2, scorePlayer1, scorePlayer2 } = req.body;

    // Validation des données
    if (!player1 || !player2) {
      return res.status(400).json({
        success: false,
        message: 'Les deux joueurs sont requis'
      });
    }

    if (player1 === player2) {
      return res.status(400).json({
        success: false,
        message: 'Les joueurs doivent être différents'
      });
    }

    if (scorePlayer1 === undefined || scorePlayer2 === undefined || 
        scorePlayer1 < 0 || scorePlayer2 < 0) {
      return res.status(400).json({
        success: false,
        message: 'Les scores doivent être valides (>= 0)'
      });
    }

    // Récupérer le groupe
    const group = await Group.findById(id)
      .populate('players', 'username email avatar');

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Groupe non trouvé'
      });
    }

    // Vérifier que les deux joueurs sont dans le groupe
    const playerIds = group.players.map(p => p._id.toString());
    if (!playerIds.includes(player1) || !playerIds.includes(player2)) {
      return res.status(400).json({
        success: false,
        message: 'Les joueurs doivent appartenir à ce groupe'
      });
    }

    // Calculer le numéro du match
    const matchCount = await Match.countDocuments({ group: id });

    // Créer le match avec les scores (statut COMPLETED)
    const match = await Match.create({
      tournament: group.tournament,
      group: group._id,
      phase: 'GROUP_STAGE',
      matchNumber: matchCount + 1,
      player1: {
        user: player1,
        score: scorePlayer1,
        isWinner: scorePlayer1 > scorePlayer2
      },
      player2: {
        user: player2,
        score: scorePlayer2,
        isWinner: scorePlayer2 > scorePlayer1
      },
      status: 'COMPLETED',
      scheduledTime: new Date(),
      isDraw: scorePlayer1 === scorePlayer2,
      completedAt: new Date()
    });

    // Ajouter le match au groupe
    group.matches.push(match._id);
    if (group.status === 'PENDING') {
      group.status = 'IN_PROGRESS';
    }
    await group.save();

    // Mettre à jour le classement
    await exports.updateGroupLeaderboard(group._id, match._id);

    // Récupérer le groupe mis à jour avec toutes les données
    const updatedGroup = await Group.findById(id)
      .populate('players', 'username email avatar')
      .populate({
        path: 'matches',
        populate: [
          { path: 'player1.user', select: 'username email avatar' },
          { path: 'player2.user', select: 'username email avatar' }
        ]
      })
      .populate('leaderboard.player', 'username email avatar');

    res.status(201).json({
      success: true,
      message: 'Match créé avec succès',
      data: updatedGroup
    });
  } catch (error) {
    console.error('Create manual match error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création du match',
      error: error.message
    });
  }
};
