import { Link, type Href } from 'expo-router';
import { Pressable, type PressableProps } from 'react-native';

type Look = PressableProps['style'];

// Link puts its own `style` on its child and drops a style that is a function,
// so the look travels under another name.
function LinkTarget({ look, style: _fromLink, ...rest }: PressableProps & { look: Look }) {
  return <Pressable {...rest} style={look} />;
}

/** Something to tap. With `href` it is a real link, so it can open in a new tab. */
export function Tap({ href, style, ...rest }: PressableProps & { href?: Href }) {
  if (!href) return <Pressable role="button" {...rest} style={style} />;
  return (
    <Link href={href} asChild>
      <LinkTarget role="link" {...rest} look={style} />
    </Link>
  );
}
