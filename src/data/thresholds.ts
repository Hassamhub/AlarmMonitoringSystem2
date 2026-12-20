export type VesselCategory = 'manufacturing' | 'service' | 'storage' | 'sugar';

export interface ParameterThresholdConfig {
  rpmMin: number;
  rpmWarningLow: number;
  rpmNominal: number;
  rpmWarningHigh: number;
  rpmMax: number;
  tempMin?: number;
  tempWarningLow?: number;
  tempNominal?: number;
  tempWarningHigh?: number;
  tempMax?: number;
  mixingTimeMaxSec: number;
  mixingTimeWarningSec: number;
}

/**
 * Configurable simulation thresholds separated cleanly from production PLC/SQL Server limits.
 * Replace these values from the plant backend API when integrating with 192.168.10.10.
 */
export const CONFIGURABLE_THRESHOLDS: Record<VesselCategory, ParameterThresholdConfig> = {
  storage: {
    rpmMin: 20,
    rpmWarningLow: 25,
    rpmNominal: 42,
    rpmWarningHigh: 65,
    rpmMax: 75,
    mixingTimeWarningSec: 10800, // 3h
    mixingTimeMaxSec: 14400, // 4h
  },
  manufacturing: {
    rpmMin: 45,
    rpmWarningLow: 55,
    rpmNominal: 110,
    rpmWarningHigh: 145,
    rpmMax: 160,
    tempMin: 18,
    tempWarningLow: 22,
    tempNominal: 45,
    tempWarningHigh: 72,
    tempMax: 76,
    mixingTimeWarningSec: 5400, // 90m
    mixingTimeMaxSec: 7200, // 120m
  },
  service: {
    rpmMin: 35,
    rpmWarningLow: 45,
    rpmNominal: 80,
    rpmWarningHigh: 130,
    rpmMax: 150,
    tempMin: 20,
    tempWarningLow: 25,
    tempNominal: 58,
    tempWarningHigh: 78,
    tempMax: 84,
    mixingTimeWarningSec: 4500, // 75m
    mixingTimeMaxSec: 6000, // 100m
  },
  sugar: {
    rpmMin: 30,
    rpmWarningLow: 40,
    rpmNominal: 75,
    rpmWarningHigh: 115,
    rpmMax: 130,
    tempMin: 35,
    tempWarningLow: 42,
    tempNominal: 64,
    tempWarningHigh: 82,
    tempMax: 88,
    mixingTimeWarningSec: 4800, // 80m
    mixingTimeMaxSec: 6000, // 100m
  },
};

export interface SugarConfigurableMetadata {
  secondaryParameterLabel: string;
  secondaryParameterUnit: string;
  secondaryNominalValue: number;
}

export const SUGAR_VESSEL_CONFIG: SugarConfigurableMetadata = {
  secondaryParameterLabel: 'Agitator Drive Load',
  secondaryParameterUnit: '%',
  secondaryNominalValue: 62,
};

export const MONITORING_SERVICE_CONFIG = {
  sqlServerHost: '192.168.10.10',
  simulationEnabled: true,
  simulationTickMs: 2000,
  staleThresholdMs: 12000,
};
