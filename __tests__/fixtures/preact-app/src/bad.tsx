const Box = () => { return null; };

// JSX ternary -> hsp/no-jsx-ternary should fire.
export const bad = (show: boolean) => { return show ? <Box /> : <Box />; };
