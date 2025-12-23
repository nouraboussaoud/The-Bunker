// Validation utilities for tournament system

/**
 * Validate if scores are valid numbers
 */
exports.validateScores = (score1, score2) => {
  console.log('validateScores called with:', { score1, score2, types: { score1: typeof score1, score2: typeof score2 } });
  
  // Check if scores are provided (0 is a valid score!)
  if (score1 === undefined || score1 === null) {
    console.log('score1 is undefined or null');
    return { valid: false, message: 'Both scores are required' };
  }
  
  if (score2 === undefined || score2 === null) {
    console.log('score2 is undefined or null');
    return { valid: false, message: 'Both scores are required' };
  }
  
  // Convert to numbers if needed
  const s1 = Number(score1);
  const s2 = Number(score2);
  
  console.log('After Number conversion:', { s1, s2, isNaN: { s1: isNaN(s1), s2: isNaN(s2) } });
  
  // Check if they're valid numbers (NaN check)
  if (isNaN(s1) || isNaN(s2)) {
    console.log('One or both scores are NaN');
    return { valid: false, message: 'Scores must be valid numbers' };
  }
  
  // Check if they're non-negative (0 is valid!)
  if (s1 < 0 || s2 < 0) {
    console.log('One or both scores are negative');
    return { valid: false, message: 'Scores cannot be negative' };
  }
  
  // Check if they're integers
  if (!Number.isInteger(s1) || !Number.isInteger(s2)) {
    console.log('One or both scores are not integers');
    return { valid: false, message: 'Scores must be whole numbers' };
  }
  
  console.log('Validation passed!');
  return { valid: true };
};

/**
 * Check if match can be updated
 */
exports.canUpdateMatch = (match) => {
  if (!match) {
    return { canUpdate: false, message: 'Match not found' };
  }
  
  if (match.locked) {
    return { canUpdate: false, message: 'Match is locked and cannot be updated' };
  }
  
  if (match.status === 'CANCELLED') {
    return { canUpdate: false, message: 'Cannot update a cancelled match' };
  }
  
  return { canUpdate: true };
};

/**
 * Check if tournament can generate groups
 */
exports.canGenerateGroups = (tournament) => {
  if (!tournament) {
    return { canGenerate: false, message: 'Tournament not found' };
  }
  
  if (tournament.groups && tournament.groups.length > 0) {
    return { canGenerate: false, message: 'Groups already exist for this tournament' };
  }
  
  if (!tournament.participants || tournament.participants.length < 4) {
    return { canGenerate: false, message: 'Tournament needs at least 4 participants' };
  }
  
  if (tournament.status === 'COMPLETED') {
    return { canGenerate: false, message: 'Tournament is already completed' };
  }
  
  return { canGenerate: true };
};

/**
 * Check if group can generate matches
 */
exports.canGenerateMatches = (group) => {
  if (!group) {
    return { canGenerate: false, message: 'Group not found' };
  }
  
  if (group.matches && group.matches.length > 0) {
    return { canGenerate: false, message: 'Matches already exist for this group' };
  }
  
  if (!group.players || group.players.length < 2) {
    return { canGenerate: false, message: 'Group needs at least 2 players' };
  }
  
  return { canGenerate: true };
};

/**
 * Check if tournament can generate final phase
 */
exports.canGenerateFinalPhase = async (tournament, Group) => {
  if (!tournament) {
    return { canGenerate: false, message: 'Tournament not found' };
  }
  
  if (!tournament.groups || tournament.groups.length === 0) {
    return { canGenerate: false, message: 'No groups exist. Generate groups first.' };
  }
  
  if (tournament.brackets && tournament.brackets.length > 0) {
    return { canGenerate: false, message: 'Final phase already generated' };
  }
  
  // Check if all groups are completed
  const groups = await Group.find({ _id: { $in: tournament.groups } });
  const allCompleted = groups.every(g => g.status === 'COMPLETED');
  
  if (!allCompleted) {
    return { 
      canGenerate: false, 
      message: 'All group matches must be completed before generating final phase' 
    };
  }
  
  // Check if all groups have winners
  const allHaveWinners = groups.every(g => g.winner);
  
  if (!allHaveWinners) {
    return { 
      canGenerate: false, 
      message: 'All groups must have determined winners' 
    };
  }
  
  // Validate winner count (should be 2, 4, 8, 16, etc.)
  const winnerCount = groups.length;
  const validCounts = [2, 4, 8, 16, 32];
  
  if (!validCounts.includes(winnerCount)) {
    return { 
      canGenerate: false, 
      message: `Invalid number of groups (${winnerCount}). Must be 2, 4, 8, or 16 for bracket generation.` 
    };
  }
  
  return { canGenerate: true };
};

/**
 * Validate players per group
 */
exports.validatePlayersPerGroup = (playersPerGroup, totalPlayers) => {
  if (!playersPerGroup || playersPerGroup < 2) {
    return { valid: false, message: 'Minimum 2 players per group required' };
  }
  
  if (playersPerGroup > totalPlayers) {
    return { valid: false, message: 'Players per group cannot exceed total players' };
  }
  
  if (totalPlayers < playersPerGroup * 2) {
    return { 
      valid: false, 
      message: `Not enough players. Need at least ${playersPerGroup * 2} players for groups of ${playersPerGroup}` 
    };
  }
  
  return { valid: true };
};

/**
 * Format consistent error response
 */
exports.errorResponse = (message, statusCode = 400) => {
  return {
    success: false,
    message,
    timestamp: new Date().toISOString()
  };
};

/**
 * Format consistent success response
 */
exports.successResponse = (data, message = 'Success') => {
  return {
    success: true,
    message,
    data,
    timestamp: new Date().toISOString()
  };
};
