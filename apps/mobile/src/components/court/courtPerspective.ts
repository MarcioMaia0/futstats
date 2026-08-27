export type CourtOrientation = 'vertical' | 'horizontal';

export type CourtPoint = {
  x: number;
  y: number;
};

export type CourtQuadrant = `Q${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8}`;

type CourtPerspectiveConfig = {
  viewBoxHeight: number;
  viewBoxWidth: number;
  visualCorners: [CourtPoint, CourtPoint, CourtPoint, CourtPoint];
};

type Matrix3 = [number, number, number, number, number, number, number, number, number];

const LOGICAL_CORNERS: [CourtPoint, CourtPoint, CourtPoint, CourtPoint] = [
  { x: 0, y: 0 },
  { x: 100, y: 0 },
  { x: 100, y: 100 },
  { x: 0, y: 100 },
];

export const COURT_PERSPECTIVE_CONFIG: Record<CourtOrientation, CourtPerspectiveConfig> = {
  horizontal: {
    viewBoxHeight: 276.6,
    viewBoxWidth: 641,
    visualCorners: [
      { x: 97.42, y: 0.27 },
      { x: 543.13, y: 0.27 },
      { x: 611.64, y: 271.07 },
      { x: 28.91, y: 271.07 },
    ],
  },
  vertical: {
    viewBoxHeight: 422.1,
    viewBoxWidth: 376.48,
    visualCorners: [
      { x: 66.01, y: 41.13 },
      { x: 308.78, y: 41.23 },
      { x: 375.27, y: 394.48 },
      { x: 1.22, y: 394.48 },
    ],
  },
};

const PERSPECTIVE_MATRICES = {
  horizontal: buildCourtPerspectiveMatrices('horizontal'),
  vertical: buildCourtPerspectiveMatrices('vertical'),
};

const VERTICAL_LATERAL_VISUAL_SCALE = 0.9;

export function courtPointToVisualPercent(point: CourtPoint, orientation: CourtOrientation): CourtPoint {
  const config = COURT_PERSPECTIVE_CONFIG[orientation];
  const orientationPoint = canonicalPointToOrientationPoint(clampCourtPoint(point), orientation);
  const visualPoint = applyHomography(PERSPECTIVE_MATRICES[orientation].logicalToVisual, orientationPoint);

  return {
    x: (visualPoint.x / config.viewBoxWidth) * 100,
    y: (visualPoint.y / config.viewBoxHeight) * 100,
  };
}

export function visualPercentToCourtPoint(point: CourtPoint, orientation: CourtOrientation): CourtPoint {
  return clampCourtPoint(orientationPointToCanonicalPoint(rawVisualPercentToOrientationPoint(point, orientation), orientation));
}

export function screenPointToCourtPoint({
  courtBounds,
  orientation,
  screenPoint,
  tokenSize = 0,
}: {
  courtBounds: { height: number; width: number; x: number; y: number };
  orientation: CourtOrientation;
  screenPoint: CourtPoint;
  tokenSize?: number;
}): CourtPoint | null {
  const visualPercent = {
    x: ((screenPoint.x - courtBounds.x) / courtBounds.width) * 100,
    y: ((screenPoint.y - courtBounds.y) / courtBounds.height) * 100,
  };
  const orientationPoint = rawVisualPercentToOrientationPoint(visualPercent, orientation);
  const tokenTolerance = resolveTokenTolerancePercent(tokenSize, courtBounds);

  if (
    orientationPoint.x < -tokenTolerance ||
    orientationPoint.x > 100 + tokenTolerance ||
    orientationPoint.y < -tokenTolerance ||
    orientationPoint.y > 100 + tokenTolerance
  ) {
    return null;
  }

  return clampCourtPoint(orientationPointToCanonicalPoint(orientationPoint, orientation));
}

export function getCourtQuadrant(point: CourtPoint): CourtQuadrant {
  const column = Math.min(3, Math.max(0, Math.floor(clamp(point.x, 0, 100) / 25)));
  const row = Math.min(1, Math.max(0, Math.floor(clamp(point.y, 0, 100) / 50)));

  return `Q${row * 4 + column + 1}` as CourtQuadrant;
}

export function isPointInsideBounds(point: CourtPoint, bounds: { height: number; width: number; x: number; y: number } | null) {
  if (!bounds) {
    return false;
  }

  return point.x >= bounds.x && point.x <= bounds.x + bounds.width && point.y >= bounds.y && point.y <= bounds.y + bounds.height;
}

function resolveTokenTolerancePercent(tokenSize: number, courtBounds: { height: number; width: number }) {
  if (!tokenSize) {
    return 0;
  }

  const radiusPercentX = (tokenSize / courtBounds.width) * 50;
  const radiusPercentY = (tokenSize / courtBounds.height) * 50;

  return Math.max(radiusPercentX, radiusPercentY);
}

function rawVisualPercentToOrientationPoint(point: CourtPoint, orientation: CourtOrientation): CourtPoint {
  const config = COURT_PERSPECTIVE_CONFIG[orientation];
  const visualPoint = {
    x: (point.x / 100) * config.viewBoxWidth,
    y: (point.y / 100) * config.viewBoxHeight,
  };

  return applyHomography(PERSPECTIVE_MATRICES[orientation].visualToLogical, visualPoint);
}

function orientationPointToCanonicalPoint(point: CourtPoint, orientation: CourtOrientation): CourtPoint {
  if (orientation === 'horizontal') {
    return {
      x: point.y,
      y: 100 - point.x,
    };
  }

  return {
    x: 50 + (point.x - 50) / VERTICAL_LATERAL_VISUAL_SCALE,
    y: point.y,
  };
}

function canonicalPointToOrientationPoint(point: CourtPoint, orientation: CourtOrientation): CourtPoint {
  if (orientation === 'horizontal') {
    return {
      x: 100 - point.y,
      y: point.x,
    };
  }

  return {
    x: 50 + (point.x - 50) * VERTICAL_LATERAL_VISUAL_SCALE,
    y: point.y,
  };
}

function buildCourtPerspectiveMatrices(orientation: CourtOrientation) {
  const visualCorners = COURT_PERSPECTIVE_CONFIG[orientation].visualCorners;

  return {
    logicalToVisual: getHomography(LOGICAL_CORNERS, visualCorners),
    visualToLogical: getHomography(visualCorners, LOGICAL_CORNERS),
  };
}

function getHomography(source: [CourtPoint, CourtPoint, CourtPoint, CourtPoint], target: [CourtPoint, CourtPoint, CourtPoint, CourtPoint]): Matrix3 {
  const rows: number[][] = [];

  source.forEach((sourcePoint, index) => {
    const targetPoint = target[index];

    rows.push([sourcePoint.x, sourcePoint.y, 1, 0, 0, 0, -targetPoint.x * sourcePoint.x, -targetPoint.x * sourcePoint.y, targetPoint.x]);
    rows.push([0, 0, 0, sourcePoint.x, sourcePoint.y, 1, -targetPoint.y * sourcePoint.x, -targetPoint.y * sourcePoint.y, targetPoint.y]);
  });

  const solution = solveLinearSystem(rows);

  return [solution[0], solution[1], solution[2], solution[3], solution[4], solution[5], solution[6], solution[7], 1];
}

function solveLinearSystem(augmentedMatrix: number[][]) {
  const matrix = augmentedMatrix.map((row) => [...row]);
  const size = matrix.length;

  for (let column = 0; column < size; column += 1) {
    let pivotRow = column;

    for (let row = column + 1; row < size; row += 1) {
      if (Math.abs(matrix[row][column]) > Math.abs(matrix[pivotRow][column])) {
        pivotRow = row;
      }
    }

    [matrix[column], matrix[pivotRow]] = [matrix[pivotRow], matrix[column]];

    const pivot = matrix[column][column] || 1;

    for (let currentColumn = column; currentColumn <= size; currentColumn += 1) {
      matrix[column][currentColumn] /= pivot;
    }

    for (let row = 0; row < size; row += 1) {
      if (row === column) {
        continue;
      }

      const factor = matrix[row][column];

      for (let currentColumn = column; currentColumn <= size; currentColumn += 1) {
        matrix[row][currentColumn] -= factor * matrix[column][currentColumn];
      }
    }
  }

  return matrix.map((row) => row[size]);
}

function applyHomography(matrix: Matrix3, point: CourtPoint): CourtPoint {
  const denominator = matrix[6] * point.x + matrix[7] * point.y + matrix[8];

  return {
    x: (matrix[0] * point.x + matrix[1] * point.y + matrix[2]) / denominator,
    y: (matrix[3] * point.x + matrix[4] * point.y + matrix[5]) / denominator,
  };
}

function clampCourtPoint(point: CourtPoint): CourtPoint {
  return {
    x: clamp(point.x, 0, 100),
    y: clamp(point.y, 0, 100),
  };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}
