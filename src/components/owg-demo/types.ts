import type { OWG_Item } from "order-with-group";

export type DemoItem = OWG_Item<number>;

export type SimulationType = "temperature" | "station" | "checklist" | "batch";

export interface SimulationMeta {
  /** Temperature in °C (null if not applicable) */
  temp?: number | null;
  /** Duration in minutes */
  duration?: number;
  /** Detailed description for the simulation panel */
  detail?: string;
  /** Icon/emoji for the stage */
  icon?: string;
  /** For checklist gates: pass/fail status */
  status?: "pass" | "fail" | "pending";
  /** For batch/yield metrics */
  yield?: number;
  target?: number;
  /** For station hand-off / batch stage labels */
  station?: string;
  batch?: string;
}

export interface Example {
  label: string;
  description: string;
  items: DemoItem[];
  badgeClass?: {
    active: string;
    inactive: string;
  };
  /** Discriminator for the simulation visualisation */
  simulationType?: SimulationType;
  /** If present, this example supports simulation mode */
  simulation?: Record<number, SimulationMeta>;
}
