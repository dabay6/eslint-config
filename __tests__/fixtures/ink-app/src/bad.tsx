const Box = () => { return null; };

// JSX ternary -> dabay6/no-jsx-ternary should fire.
export const bad = (show: boolean) => { return show ? <Box /> : <Box />; };
