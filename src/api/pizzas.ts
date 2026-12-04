import type { Pizza } from '../types/pizza';

// Anything inside /public is served as-is by Vite, so this file
// plays the role of a "backend" for us. Later you could swap this one
// string for a real API address and nothing else in the app changes.
const PIZZAS_URL = '/pizzas.json';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// This is the queryFn: a plain async function that returns the data
// (or throws). It knows NOTHING about React or TanStack Query.
export async function fetchPizzas(): Promise<Pizza[]> {
  // Fake slow network, so you can actually SEE the loading state.
  // Delete this line when you're done experimenting.
  await sleep(800);

  const res = await fetch(PIZZAS_URL);

  // fetch() only rejects when the network itself fails. A 404 or a 500
  // is still a "successful" fetch as far as the browser is concerned,
  // so we must turn bad statuses into errors ourselves. TanStack Query
  // only knows something went wrong if the queryFn throws.
  if (!res.ok) {
    throw new Error(`Server answered ${res.status}`);
  }

  return res.json();
}
