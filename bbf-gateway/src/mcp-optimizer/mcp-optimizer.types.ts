import { registerEnumType } from '@nestjs/graphql';
import type { BusStatus } from '../buses/buses.types.js';

export const OptimizationCriterion = {
  CHEAPEST: 'CHEAPEST',
  FASTEST: 'FASTEST',
  BALANCED: 'BALANCED',
} as const;

export type OptimizationCriterion =
  (typeof OptimizationCriterion)[keyof typeof OptimizationCriterion];

export const OptimizationCriteria = OptimizationCriterion;

registerEnumType(OptimizationCriterion, { name: 'OptimizationCriteria' });

export interface OptimizeCity {
  id: string;
  nombre: string;
  pais?: string;
  region?: string;
}

export interface OptimizeBus {
  id: string;
  patente: string;
  empresa: string;
  estado: BusStatus;
}

export interface OptimizeTravelCandidate {
  id: string;
  costo: number;
  divisa: string;
  duracionMinutos: number;
  horaSalida: string;
  diasOperacion: number[];
  bus: OptimizeBus;
}

export interface OptimizeRequest {
  criterio?: OptimizationCriterion;
  diaOperacion?: number;
  inicio: OptimizeCity;
  destino: OptimizeCity;
  travels: OptimizeTravelCandidate[];
}

export interface OptimizeResponse {
  recommendedTravelId: string;
  criterioUsado: OptimizationCriterion;
  justificacion: string;
  alternativas: string[];
}
