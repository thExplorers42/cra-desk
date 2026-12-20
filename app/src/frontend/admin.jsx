import React, { useState } from 'react';
import ForgeReconciler, { Button, Code, Stack, Text } from '@forge/react';
import { invoke } from '@forge/bridge';

const App = () => {
  const [out, setOut] = useState(null);
  return (
    <Stack space="space.200">
      <Text>Assets access check</Text>
      <Button onClick={async () => setOut(await invoke('probe'))}>Run check</Button>
      {out && <Code>{JSON.stringify(out)}</Code>}
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
