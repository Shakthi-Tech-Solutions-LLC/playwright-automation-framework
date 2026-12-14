/** Strongly typed demo data independent of a real customer environment. */
export interface DemoUser {
  id: number;
  name: string;
}

export const demoUsers: readonly DemoUser[] = [
  { id: 1, name: 'Sample One' },
  { id: 2, name: 'Sample Two' },
];
