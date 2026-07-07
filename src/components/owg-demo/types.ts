export interface DemoItem {
  id: number;
  order: number;
  title?: string;
  parentId?: number | null;
}

export interface SimulationMeta {
  /** Temperature in °C (null if not applicable) */
  temp?: number | null;
  /** Duration in minutes */
  duration?: number;
  /** Detailed description for the simulation panel */
  detail?: string;
  /** Icon/emoji for the stage */
  icon?: string;
}

export interface Example {
  label: string;
  description: string;
  items: DemoItem[];
  classname?: string;
  /** If present, this example supports simulation mode */
  simulation?: Record<number, SimulationMeta>;
}
