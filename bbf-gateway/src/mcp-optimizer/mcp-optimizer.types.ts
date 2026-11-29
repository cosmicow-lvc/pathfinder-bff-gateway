export type OptimizationCriterion = 'CHEAPEST' | 'FASTEST' | 'BALANCED';
export type OptimizationCriteria = OptimizationCriterion;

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
  estado: 'ACTIVO' | 'EN_MANTENCION' | 'INACTIVO';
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
