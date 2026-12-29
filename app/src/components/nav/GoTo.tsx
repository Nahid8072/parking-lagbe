import { Redirect, type Href } from 'expo-router';
import { useState } from 'react';

/**
 * Leaves for another page. It keeps to its first answer: while the router moves, the address
 * changes, and a target worked out from the address would change with it.
 */
export function GoTo({ href }: { href: Href }) {
  const [first] = useState(href);
  return <Redirect href={first} />;
}
