// Standard pattern for testing Express/Prisma apps without a live database:
// every model delegate is a jest.fn() the test can configure per-case.
// This lets us exercise real route wiring, middleware, validation, and
// controller orchestration logic without needing a running Postgres engine.

function buildDelegate() {
  return {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
    upsert: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
    groupBy: jest.fn(),
    aggregate: jest.fn(),
  };
}

const prismaMock = {
  user: buildDelegate(),
  refreshToken: buildDelegate(),
  city: buildDelegate(),
  cityPricing: buildDelegate(),
  technicianProfile: buildDelegate(),
  booking: buildDelegate(),
  payment: buildDelegate(),
  earning: buildDelegate(),
  review: buildDelegate(),
  chatMessage: buildDelegate(),
  language: buildDelegate(),
};

module.exports = prismaMock;
