export interface MuseumPlateSpec {
  kicker: string;
  heading: string;
  subtitle: string;
  lines?: string[];
  variant?: "project" | "skills" | "socials" | "contact";
}

export interface MuseumExhibitInput {
  id: string;
  image: string;
  title: string;
  discipline: string;
  year: string;
  plate?: MuseumPlateSpec;
}

export interface MuseumOptions {
  exhibits: MuseumExhibitInput[];
  wall: string;
  floor: string;
  stone: string;
  frame: string;
  accent: string;
  ink: string;
  mount: string;
  rooms: string[];
  closing: string;
  displayFont: string;
  bodyFont: string;
  onReady?: () => void;
  onActive?: (index: number) => void;
  onMove?: (progress: number, x: number, z: number, yaw: number) => void;
}

export interface MuseumPlan {
  walls: [number, number][][];
  solids: [number, number, number, number][];
  circles: [number, number, number][];
  plinths: [number, number, number][];
  arches: [number, number, number][];
  route: [number, number][];
  works: { x: number; z: number; nx: number; nz: number; w: number; s: number }[];
}

export interface MuseumApi {
  nudge(delta: number, free?: boolean, reach?: number): void;
  fling(velocity: number): void;
  hold(): void;
  pointer(x: number, y: number): void;
  look(yaw: number, pitch: number): void;
  jump(s: number): void;
  goTo(index: number): void;
  goToStart(): void;
  goToEnd(): void;
  stepWork(dir: number): number;
  walkTo(x: number, y: number): boolean;
  pick(x: number, y: number): number;
  focus(index: number): Promise<void>;
  setInset(fraction: number): void;
  release(): Promise<void>;
  updateExhibits(exhibits: MuseumExhibitInput[], rooms?: string[], closing?: string): void;
  plan(): MuseumPlan;
  destroy(): void;
}
