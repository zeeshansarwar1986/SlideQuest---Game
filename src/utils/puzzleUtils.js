
/**
 * Generates a solved grid of size N x N.
 * 0 represents the empty space.
 */
export const generateSolvedGrid = (size) => {
  const grid = [];
  for (let i = 1; i < size * size; i++) {
    grid.push(i);
  }
  grid.push(0);
  return grid;
};

/**
 * Checks if a move is valid (adjacent to the blank space).
 */
export const isValidMove = (index, blankIndex, size) => {
  const row = Math.floor(index / size);
  const col = index % size;
  const blankRow = Math.floor(blankIndex / size);
  const blankCol = blankIndex % size;

  const rowDiff = Math.abs(row - blankRow);
  const colDiff = Math.abs(col - blankCol);

  return (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
};

/**
 * Shuffles the grid by performing random valid moves to ensure solvability.
 */
export const shuffleGrid = (size, difficultyMoves = 100) => {
  let grid = generateSolvedGrid(size);
  let blankIndex = grid.indexOf(0);

  for (let i = 0; i < difficultyMoves; i++) {
    const neighbors = [];
    const row = Math.floor(blankIndex / size);
    const col = blankIndex % size;

    // Up
    if (row > 0) neighbors.push(blankIndex - size);
    // Down
    if (row < size - 1) neighbors.push(blankIndex + size);
    // Left
    if (col > 0) neighbors.push(blankIndex - 1);
    // Right
    if (col < size - 1) neighbors.push(blankIndex + 1);

    const randomNeighbor = neighbors[Math.floor(Math.random() * neighbors.length)];
    // Swap blank with random neighbor
    [grid[blankIndex], grid[randomNeighbor]] = [grid[randomNeighbor], grid[blankIndex]];
    blankIndex = randomNeighbor;
  }

  // If by chance the shuffled grid is already solved, shuffle more
  if (isSolved(grid)) {
    return shuffleGrid(size, difficultyMoves + 10);
  }

  return grid;
};

/**
 * Checks if the grid is in its solved state.
 */
export const isSolved = (grid) => {
  for (let i = 0; i < grid.length - 1; i++) {
    if (grid[i] !== i + 1) return false;
  }
  return grid[grid.length - 1] === 0;
};

/**
 * Calculates the Manhattan distance (sum of distances of tiles from their solved positions).
 * Useful for difficulty assessment or AI hints (if added later).
 */
export const calculateManhattanDistance = (grid, size) => {
  let distance = 0;
  for (let i = 0; i < grid.length; i++) {
    const value = grid[i];
    if (value !== 0) {
      const targetIndex = value - 1;
      const currentRow = Math.floor(i / size);
      const currentCol = i % size;
      const targetRow = Math.floor(targetIndex / size);
      const targetCol = targetIndex % size;
      distance += Math.abs(currentRow - targetRow) + Math.abs(currentCol - targetCol);
    }
  }
  return distance;
};
