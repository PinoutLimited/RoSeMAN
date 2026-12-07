import type {
  MarkerSensorEntry,
  MeasurementRepository,
} from '../../database/repositories/measurement.repository.js';
import type { GovSourceRepository } from '../../database/repositories/gov-source.repository.js';
import type { SensorRepository } from '../../database/repositories/sensor.repository.js';
import { SensorService } from './sensor.service.js';

const entry = (
  sensor_id: string,
  device_model: string,
  owner = '',
): MarkerSensorEntry => ({
  sensor_id,
  model: 2,
  geo: { lat: 0, lng: 0 },
  donated_by: '',
  device_model,
  owner,
  timestamp: 500,
});

describe('SensorService.getDirectory', () => {
  it('places and first measurement per sensor, no gov stations, first measurement read once', async () => {
    const findFirstTimestamp = jest.fn((id: string) =>
      Promise.resolve(id === 'u1' ? 100 : null),
    );
    const service = new SensorService(
      {
        findMarkerSensorsInRange: jest
          .fn()
          .mockResolvedValue([
            entry('u1', 'urban', '4Owner'),
            entry('i1', 'insight'),
            entry('g1', 'gov'),
          ]),
        findFirstTimestamp,
      } as unknown as MeasurementRepository,
      {
        findPlaces: jest
          .fn()
          .mockResolvedValue([
            { sensor_id: 'u1', city: 'Limassol', state: '', country: 'Cyprus' },
          ]),
      } as unknown as SensorRepository,
      {} as GovSourceRepository,
    );

    const result = await service.getDirectory(0, 600);
    expect(result).toEqual([
      {
        sensor_id: 'u1',
        device_model: 'urban',
        owner: '4Owner',
        timestamp: 500,
        first_seen: 100,
        city: 'Limassol',
        state: null,
        country: 'Cyprus',
      },
      {
        sensor_id: 'i1',
        device_model: 'insight',
        timestamp: 500,
        first_seen: null,
        city: null,
        state: null,
        country: null,
      },
    ]);

    await service.getDirectory(0, 600);
    expect(
      findFirstTimestamp.mock.calls.filter(([id]) => id === 'u1'),
    ).toHaveLength(1);
  });
});
