jest.mock('../src/config/prisma', () => require('./__mocks__/prismaMock'));

const prisma = require('../src/config/prisma');
const { calculatePrice, haversineKm } = require('../src/services/pricingService');

describe('pricingService.haversineKm', () => {
  it('returns ~0 for identical coordinates', () => {
    expect(haversineKm(6.45, 3.39, 6.45, 3.39)).toBeCloseTo(0, 5);
  });

  it('returns a sane distance for two known Lagos-area points', () => {
    // Lagos Island to Lekki — roughly 15-22km depending on exact points used
    const km = haversineKm(6.4541, 3.3947, 6.4698, 3.5852);
    expect(km).toBeGreaterThan(10);
    expect(km).toBeLessThan(25);
  });
});

describe('pricingService.calculatePrice', () => {
  beforeEach(() => jest.clearAllMocks());

  it('throws a 422 AppError when no pricing plan exists for the city/vehicle combo', async () => {
    prisma.cityPricing.findUnique.mockResolvedValue(null);

    await expect(
      calculatePrice({ cityId: 'city-1', vehicleType: 'SEDAN', lat: 6.45, lng: 3.39 })
    ).rejects.toMatchObject({ statusCode: 422 });
  });

  it('computes base + per-km * distance correctly', async () => {
    prisma.cityPricing.findUnique.mockResolvedValue({
      basePrice: 10,
      pricePerKm: 2,
      currency: 'USD',
    });
    prisma.city.findUnique.mockResolvedValue({ centerLat: 6.45, centerLng: 3.39 });

    // Booking location is the same as city center -> distance ~0 -> price should equal base price
    const result = await calculatePrice({ cityId: 'city-1', vehicleType: 'SEDAN', lat: 6.45, lng: 3.39 });
    expect(result.price).toBeCloseTo(10, 1);
    expect(result.currency).toBe('USD');
  });

  it('scales price with distance from city center', async () => {
    prisma.cityPricing.findUnique.mockResolvedValue({
      basePrice: 5,
      pricePerKm: 1,
      currency: 'USD',
    });
    prisma.city.findUnique.mockResolvedValue({ centerLat: 6.45, centerLng: 3.39 });

    // A point further from the center should yield a strictly higher price than the base
    const result = await calculatePrice({ cityId: 'city-1', vehicleType: 'SEDAN', lat: 6.55, lng: 3.49 });
    expect(result.price).toBeGreaterThan(5);
  });
});
