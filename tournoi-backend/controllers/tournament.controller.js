const Tournament = require('../models/Tournament.model');
const User = require('../models/User.model');
const Group = require('../models/Group.model');
const Match = require('../models/Match.model');
const Notification = require('../models/Notification.model');

// @desc    Get all tournaments
// @route   GET /api/tournaments
// @access  Public
exports.getAllTournaments = async (req, res) => {
  try {
    const { status, game } = req.query;
    const filter = {};
    
    if (status) filter.status = status;
    if (game) filter.game = new RegExp(game, 'i');
    
    const tournaments = await Tournament.find(filter)
      .populate('createdBy', 'username avatar')
      .populate('winner', 'username avatar stats')
      .sort({ createdAt: -1 });
    
    // Update status for each tournament
    for (const tournament of tournaments) {
      tournament.updateStatus();
      await tournament.save();
    }
    
    res.status(200).json({
      success: true,
      count: tournaments.length,
      data: tournaments
    });
  } catch (error) {
    console.error('Get tournaments error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching tournaments',
      error: error.message
    });
  }
};

// @desc    Get single tournament
// @route   GET /api/tournaments/:id
// @access  Public
exports.getTournament = async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.id)
      .populate('createdBy', 'username avatar')
      .populate('participants.user', 'username avatar stats')
      .populate('winner', 'username avatar stats')
      .populate({
        path: 'groups',
        populate: [
          {
            path: 'players',
            select: 'username avatar email'
          },
          {
            path: 'matches',
            populate: [
              { path: 'player1.user', select: 'username avatar email' },
              { path: 'player2.user', select: 'username avatar email' }
            ]
          },
          {
            path: 'leaderboard.player',
            select: 'username avatar email'
          }
        ]
      });
    
    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found'
      });
    }
    
    tournament.updateStatus();
    await tournament.save();
    
    res.status(200).json({
      success: true,
      data: tournament
    });
  } catch (error) {
    console.error('Get tournament error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching tournament',
      error: error.message
    });
  }
};

// @desc    Create tournament
// @route   POST /api/tournaments
// @access  Private (Admin)
exports.createTournament = async (req, res) => {
  try {
    console.log('Creating tournament with data:', JSON.stringify(req.body, null, 2));
    req.body.createdBy = req.user.id;
    
    const tournament = await Tournament.create(req.body);
    
    res.status(201).json({
      success: true,
      message: 'Tournament created successfully',
      data: tournament
    });
  } catch (error) {
    console.error('Create tournament error:', error);
    console.error('Error details:', error.message);
    if (error.errors) {
      console.error('Validation errors:', Object.keys(error.errors));
    }
    res.status(500).json({
      success: false,
      message: 'Error creating tournament',
      error: error.message
    });
  }
};

// @desc    Update tournament
// @route   PUT /api/tournaments/:id
// @access  Private (Admin)
exports.updateTournament = async (req, res) => {
  try {
    const tournament = await Tournament.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found'
      });
    }
    
    res.status(200).json({
      success: true,
      message: 'Tournament updated successfully',
      data: tournament
    });
  } catch (error) {
    console.error('Update tournament error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating tournament',
      error: error.message
    });
  }
};

// @desc    Delete tournament
// @route   DELETE /api/tournaments/:id
// @access  Private (Admin)
exports.deleteTournament = async (req, res) => {
  try {
    const tournament = await Tournament.findByIdAndDelete(req.params.id);
    
    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found'
      });
    }
    
    // Delete associated groups and matches
    await Group.deleteMany({ tournament: req.params.id });
    await Match.deleteMany({ tournament: req.params.id });
    
    res.status(200).json({
      success: true,
      message: 'Tournament deleted successfully'
    });
  } catch (error) {
    console.error('Delete tournament error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting tournament',
      error: error.message
    });
  }
};

// @desc    Register for tournament
// @route   POST /api/tournaments/:id/register
// @access  Private
exports.registerForTournament = async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.id);
    
    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found'
      });
    }
    
    // Check if registration is open
    tournament.updateStatus();
    if (tournament.status !== 'REGISTRATION_OPEN') {
      return res.status(400).json({
        success: false,
        message: 'Registration is not open for this tournament'
      });
    }
    
    // Check if tournament is full
    if (tournament.participants.length >= tournament.maxParticipants) {
      return res.status(400).json({
        success: false,
        message: 'Tournament is full'
      });
    }
    
    // Check if already registered
    const alreadyRegistered = tournament.participants.some(
      p => p.user.toString() === req.user.id
    );
    
    if (alreadyRegistered) {
      return res.status(400).json({
        success: false,
        message: 'You are already registered for this tournament'
      });
    }
    
    // Register user
    tournament.participants.push({
      user: req.user.id,
      registeredAt: new Date()
    });
    
    await tournament.save();

    // Auto-generate bracket if tournament is full
    if (tournament.participants.length >= tournament.maxParticipants) {
      tournament.status = 'REGISTRATION_CLOSED';
      await tournament.save();
      
      // Generate bracket automatically
      const { generateBracketInternal } = require('./bracket.controller');
      try {
        await generateBracketInternal(tournament._id);
        console.log('✅ Bracket auto-generated for full tournament');
      } catch (error) {
        console.error('❌ Error auto-generating bracket:', error.message);
      }
    }
    
    // Create notification
    await Notification.create({
      user: req.user.id,
      type: 'REGISTRATION_SUCCESS',
      title: 'Registration Successful',
      message: `You have successfully registered for ${tournament.name}`,
      link: `/tournaments/${tournament._id}`
    });
    
    // Emit socket event
    const io = req.app.get('io');
    io.emit('tournament:registration', {
      tournamentId: tournament._id,
      userId: req.user.id,
      username: req.user.username
    });
    
    res.status(200).json({
      success: true,
      message: 'Successfully registered for tournament',
      data: tournament
    });
  } catch (error) {
    console.error('Register tournament error:', error);
    res.status(500).json({
      success: false,
      message: 'Error registering for tournament',
      error: error.message
    });
  }
};

// @desc    Unregister from tournament
// @route   DELETE /api/tournaments/:id/register
// @access  Private
exports.unregisterFromTournament = async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.id);
    
    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found'
      });
    }
    
    // Check if can unregister
    if (tournament.status !== 'REGISTRATION_OPEN') {
      return res.status(400).json({
        success: false,
        message: 'Cannot unregister at this time'
      });
    }
    
    // Remove user from participants
    tournament.participants = tournament.participants.filter(
      p => p.user.toString() !== req.user.id
    );
    
    await tournament.save();
    
    res.status(200).json({
      success: true,
      message: 'Successfully unregistered from tournament'
    });
  } catch (error) {
    console.error('Unregister tournament error:', error);
    res.status(500).json({
      success: false,
      message: 'Error unregistering from tournament',
      error: error.message
    });
  }
};

// @desc    Get tournament leaderboard
// @route   GET /api/tournaments/:id/leaderboard
// @access  Public
exports.getTournamentLeaderboard = async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.id)
      .populate('participants.user', 'username avatar stats');
    
    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found'
      });
    }
    
    const leaderboard = tournament.participants
      .map(p => ({
        user: p.user,
        seed: p.seed,
        eliminated: p.eliminated
      }))
      .sort((a, b) => (a.seed || 999) - (b.seed || 999));
    
    res.status(200).json({
      success: true,
      data: leaderboard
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

// @desc    Generate final phase bracket from group winners
// @route   POST /api/tournaments/:id/final-phase/generate
// @access  Private (Admin)
exports.generateFinalPhase = async (req, res) => {
  try {
    const { id } = req.params;

    const tournament = await Tournament.findById(id)
      .populate({
        path: 'groups',
        populate: {
          path: 'winner',
          select: 'username email avatar'
        }
      });

    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found'
      });
    }

    // Check if all groups have winners
    const allGroupsCompleted = tournament.groups.every(group => group.winner);
    
    if (!allGroupsCompleted) {
      return res.status(400).json({
        success: false,
        message: 'Not all groups have been completed. Please complete all group matches first.'
      });
    }

    // Get all group winners
    const winners = tournament.groups
      .map(group => group.winner)
      .filter(winner => winner !== null);

    if (winners.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Need at least 2 group winners to generate final phase'
      });
    }

    // Generate brackets
    const brackets = [];
    let matchNumber = 1;

    // If 4 winners: create semifinals
    if (winners.length === 4) {
      // Semifinal 1
      const semi1 = await Match.create({
        tournament: tournament._id,
        phase: 'SEMIFINAL',
        matchNumber: matchNumber++,
        player1: {
          user: winners[0]._id,
          score: null,
          isWinner: false
        },
        player2: {
          user: winners[1]._id,
          score: null,
          isWinner: false
        },
        status: 'PENDING'
      });

      // Semifinal 2
      const semi2 = await Match.create({
        tournament: tournament._id,
        phase: 'SEMIFINAL',
        matchNumber: matchNumber++,
        player1: {
          user: winners[2]._id,
          score: null,
          isWinner: false
        },
        player2: {
          user: winners[3]._id,
          score: null,
          isWinner: false
        },
        status: 'PENDING'
      });

      brackets.push({
        round: 'SEMIFINAL',
        matches: [semi1._id, semi2._id]
      });

      // Create placeholder final (to be updated when semifinals complete)
      const final = await Match.create({
        tournament: tournament._id,
        phase: 'FINAL',
        matchNumber: matchNumber++,
        player1: {
          user: null,
          score: null,
          isWinner: false
        },
        player2: {
          user: null,
          score: null,
          isWinner: false
        },
        status: 'PENDING'
      });

      brackets.push({
        round: 'FINAL',
        matches: [final._id]
      });
    } 
    // If 2 winners: create final directly
    else if (winners.length === 2) {
      const final = await Match.create({
        tournament: tournament._id,
        phase: 'FINAL',
        matchNumber: matchNumber++,
        player1: {
          user: winners[0]._id,
          score: null,
          isWinner: false
        },
        player2: {
          user: winners[1]._id,
          score: null,
          isWinner: false
        },
        status: 'PENDING'
      });

      brackets.push({
        round: 'FINAL',
        matches: [final._id]
      });
    }
    // For other numbers (3, 5+), create direct elimination bracket
    else {
      // Pair up winners for semifinals/quarterfinals
      for (let i = 0; i < winners.length; i += 2) {
        if (i + 1 < winners.length) {
          const match = await Match.create({
            tournament: tournament._id,
            phase: 'SEMIFINAL',
            matchNumber: matchNumber++,
            player1: {
              user: winners[i]._id,
              score: null,
              isWinner: false
            },
            player2: {
              user: winners[i + 1]._id,
              score: null,
              isWinner: false
            },
            status: 'PENDING'
          });

          if (!brackets.find(b => b.round === 'SEMIFINAL')) {
            brackets.push({
              round: 'SEMIFINAL',
              matches: []
            });
          }
          brackets.find(b => b.round === 'SEMIFINAL').matches.push(match._id);
        }
      }

      // Create placeholder final
      const final = await Match.create({
        tournament: tournament._id,
        phase: 'FINAL',
        matchNumber: matchNumber++,
        player1: {
          user: null,
          score: null,
          isWinner: false
        },
        player2: {
          user: null,
          score: null,
          isWinner: false
        },
        status: 'PENDING'
      });

      brackets.push({
        round: 'FINAL',
        matches: [final._id]
      });
    }

    // Update tournament
    tournament.brackets = brackets;
    await tournament.save();

    // Populate and return
    await tournament.populate({
      path: 'brackets.matches',
      populate: {
        path: 'player1.user player2.user',
        select: 'username email avatar'
      }
    });

    res.status(201).json({
      success: true,
      message: 'Final phase brackets generated successfully',
      data: tournament.brackets
    });
  } catch (error) {
    console.error('Generate final phase error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating final phase',
      error: error.message
    });
  }
};

// @desc    Get tournament champion
// @route   GET /api/tournaments/:id/champion
// @access  Public
exports.getTournamentChampion = async (req, res) => {
  try {
    const { id } = req.params;

    const tournament = await Tournament.findById(id)
      .populate('winner', 'username email avatar stats');

    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found'
      });
    }

    // If winner already set, return it
    if (tournament.winner) {
      return res.status(200).json({
        success: true,
        data: {
          champion: tournament.winner,
          status: 'COMPLETED'
        }
      });
    }

    // Check if final match is completed
    const finalBracket = tournament.brackets.find(b => b.round === 'FINAL');
    
    if (!finalBracket || !finalBracket.matches || finalBracket.matches.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Final phase not yet generated'
      });
    }

    const finalMatch = await Match.findById(finalBracket.matches[0])
      .populate('player1.user player2.user');

    if (!finalMatch || finalMatch.status !== 'COMPLETED') {
      return res.status(400).json({
        success: false,
        message: 'Final match not yet completed'
      });
    }

    // Determine and set winner
    let championId;
    if (finalMatch.player1.isWinner) {
      championId = finalMatch.player1.user._id;
    } else if (finalMatch.player2.isWinner) {
      championId = finalMatch.player2.user._id;
    }

    if (championId) {
      tournament.winner = championId;
      tournament.status = 'COMPLETED';
      await tournament.save();

      await tournament.populate('winner', 'username email avatar stats');

      // Send notification to champion
      await Notification.create({
        user: championId,
        type: 'TOURNAMENT_WIN',
        title: 'Tournament Champion!',
        message: `Congratulations! You won ${tournament.name}!`,
        link: `/tournaments/${tournament._id}`
      });

      return res.status(200).json({
        success: true,
        data: {
          champion: tournament.winner,
          status: 'COMPLETED'
        }
      });
    }

    res.status(400).json({
      success: false,
      message: 'Could not determine champion'
    });
  } catch (error) {
    console.error('Get tournament champion error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching tournament champion',
      error: error.message
    });
  }
};

// @desc    Reset tournament (delete groups, matches, brackets)
// @route   POST /api/tournaments/:id/reset
// @access  Private/Admin
exports.resetTournament = async (req, res) => {
  try {
    const { id } = req.params;

    // Find tournament
    const tournament = await Tournament.findById(id);
    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found'
      });
    }

    // Prevent reset for completed tournaments unless forced
    if (tournament.status === 'COMPLETED' && !req.body.force) {
      return res.status(400).json({
        success: false,
        message: 'Cannot reset completed tournament without force flag',
        hint: 'Send { "force": true } in request body to override'
      });
    }

    console.log(`[TOURNAMENT RESET] Admin ${req.user.id} resetting tournament ${id}`);

    // Delete all groups for this tournament
    const deletedGroups = await Group.deleteMany({ tournament: id });
    console.log(`[TOURNAMENT RESET] Deleted ${deletedGroups.deletedCount} groups`);

    // Delete all matches for this tournament
    const deletedMatches = await Match.deleteMany({ tournament: id });
    console.log(`[TOURNAMENT RESET] Deleted ${deletedMatches.deletedCount} matches`);

    // Reset tournament fields
    tournament.brackets = {
      semifinals: [],
      finals: [],
      thirdPlace: null
    };
    tournament.winner = null;
    tournament.status = 'REGISTRATION'; // Reset to registration phase
    tournament.currentPhase = 'GROUP_STAGE';

    await tournament.save();

    console.log(`[TOURNAMENT RESET] Tournament ${id} reset successfully`);

    res.status(200).json({
      success: true,
      message: 'Tournament reset successfully',
      data: {
        deletedGroups: deletedGroups.deletedCount,
        deletedMatches: deletedMatches.deletedCount,
        tournament
      }
    });
  } catch (error) {
    console.error('Reset tournament error:', error);
    res.status(500).json({
      success: false,
      message: 'Error resetting tournament',
      error: error.message
    });
  }
};

// @desc    Check if all groups have completed current round and advance to next
// @route   POST /api/tournaments/:id/advance-round
// @access  Admin
exports.advanceTournamentRound = async (req, res) => {
  try {
    const { id } = req.params;

    const tournament = await Tournament.findById(id);
    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found'
      });
    }

    // Get all groups for this tournament
    const groups = await Group.find({ tournament: id })
      .populate('matches')
      .populate('activePlayers', 'username')
      .populate('leaderboard.player', 'username');

    if (groups.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No groups found for this tournament'
      });
    }

    const currentRound = groups[0].currentRound || 1;
    let allGroupsCompleted = true;
    const groupsStatus = [];

    // Check each group
    for (const group of groups) {
      const roundMatches = await Match.find({
        _id: { $in: group.matches },
        round: currentRound
      });

      const completed = roundMatches.every(match => match.status === 'COMPLETED');
      groupsStatus.push({
        groupName: group.groupName,
        completed,
        completedMatches: roundMatches.filter(m => m.status === 'COMPLETED').length,
        totalMatches: roundMatches.length
      });

      if (!completed) {
        allGroupsCompleted = false;
      }
    }

    if (!allGroupsCompleted) {
      return res.status(200).json({
        success: false,
        message: 'Not all groups have completed their matches',
        data: {
          currentRound,
          groupsStatus,
          canAdvance: false
        }
      });
    }

    // All groups completed - advance each group to next round
    const advancedGroups = [];
    const allQualifiers = [];

    for (const group of groups) {
      // Calculate leaderboard
      await group.calculateLeaderboard();
      
      // Get top 2 players
      const sortedLeaderboard = [...group.leaderboard].sort((a, b) => {
        if (b.PTS !== a.PTS) return b.PTS - a.PTS;
        return b.Diff - a.Diff;
      });

      const qualifiers = sortedLeaderboard.slice(0, 2).map(entry => entry.player);
      allQualifiers.push(...qualifiers);

      // Check if this is the final (only 2 players left)
      if (qualifiers.length === 2) {
        group.activePlayers = qualifiers;
        group.currentRound = currentRound + 1;
        group.totalRounds = currentRound + 1;
        
        // If this is the last possible round (final)
        if (group.activePlayers.length === 2 && currentRound > 1) {
          group.status = 'FINAL_ROUND';
        }
        
        await group.save();

        // Generate matches for next round
        await exports.generateGroupMatches({ params: { id: group._id } }, {
          status: () => ({
            json: () => {}
          })
        });

        advancedGroups.push({
          groupName: group.groupName,
          qualifiers: qualifiers.length,
          nextRound: group.currentRound
        });

        // Send notifications
        for (const playerId of qualifiers) {
          await Notification.create({
            user: playerId,
            type: 'ROUND_ADVANCED',
            title: `Qualifié pour le Tour ${group.currentRound}!`,
            message: `Félicitations! Vous êtes qualifié pour le Tour ${group.currentRound} de ${group.groupName}.`,
            link: `/tournaments/${tournament._id}`
          });
        }
      } else {
        // Determine winner if only 1 player left
        group.winner = qualifiers[0];
        group.status = 'COMPLETED';
        await group.save();

        advancedGroups.push({
          groupName: group.groupName,
          winner: qualifiers[0],
          status: 'COMPLETED'
        });
      }
    }

    res.status(200).json({
      success: true,
      message: `Round ${currentRound} completed! All groups advanced to Round ${currentRound + 1}`,
      data: {
        completedRound: currentRound,
        nextRound: currentRound + 1,
        advancedGroups,
        totalQualifiers: allQualifiers.length
      }
    });
  } catch (error) {
    console.error('Advance tournament round error:', error);
    res.status(500).json({
      success: false,
      message: 'Error advancing tournament round',
      error: error.message
    });
  }
};

// @desc    Get bracket matches (semifinals and final)
// @route   GET /api/tournaments/:id/bracket-matches
// @access  Public
exports.getBracketMatches = async (req, res) => {
  try {
    const { id } = req.params;

    // Get all matches for this tournament that are SEMIFINAL or FINAL phase
    const matches = await Match.find({
      tournament: id,
      phase: { $in: ['SEMIFINAL', 'FINAL'] }
    })
      .populate('player1.user', 'username avatar')
      .populate('player2.user', 'username avatar')
      .sort({ phase: 1, matchNumber: 1 });

    // Transform matches for frontend
    const bracketMatches = matches.map(match => ({
      _id: match._id,
      player1: match.player1.user,
      player2: match.player2.user,
      score1: match.player1.score,
      score2: match.player2.score,
      winner: match.player1.isWinner ? match.player1.user : (match.player2.isWinner ? match.player2.user : null),
      phase: match.phase,
      matchNumber: match.matchNumber,
      status: match.status
    }));

    res.status(200).json({
      success: true,
      data: bracketMatches
    });
  } catch (error) {
    console.error('Get bracket matches error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching bracket matches',
      error: error.message
    });
  }
};

