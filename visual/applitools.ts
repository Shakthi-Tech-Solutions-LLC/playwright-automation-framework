import { createRequire } from 'node:module';
import type { ImageSession } from './provider';
import { visualConfig } from './config';

interface ImagesSDK {
  Eyes: new () => {
    setServerUrl(url: string): void;
    setApiKey(key: string): void;
    setBatch(name: string, id: string): void;
    setSaveNewTests(save: boolean): void;
    open(app: string, test: string): Promise<void>;
    check(name: string, target: unknown): Promise<unknown>;
    close(throwOnFailure: boolean): Promise<{ status: string; isNew: boolean }>;
    abort(): Promise<unknown>;
  };
  Target: { image(png: Buffer): unknown };
}

export async function openImages(
  testId: string,
  env = process.env,
  load: () => ImagesSDK = () => createRequire(__filename)('@applitools/eyes-images'),
): Promise<ImageSession> {
  if (visualConfig(env).provider !== 'applitools')
    throw new Error('External visual testing is disabled.');
  const server = 'https://eyes.applitools.com';
  if (env.APPLITOOLS_SERVER_URL && env.APPLITOOLS_SERVER_URL !== server)
    throw new Error('Only the public Eyes server is configured.');
  let eyes: InstanceType<ImagesSDK['Eyes']> | undefined;
  const abort = async () => {
    try {
      await eyes?.abort();
    } catch {
      /* Never forward SDK error details. */
    }
  };
  try {
    const sdk = load();
    const client = new sdk.Eyes();
    eyes = client;
    client.setServerUrl(server);
    client.setApiKey(env.APPLITOOLS_API_KEY!.trim());
    client.setBatch(
      env.APPLITOOLS_BATCH_NAME || 'Visual checks',
      env.APPLITOOLS_BATCH_ID || testId,
    );
    client.setSaveNewTests(false);
    await client.open(env.APPLITOOLS_APP_NAME || 'Playwright automation', testId);
    return {
      async check(name, png) {
        try {
          await client.check(name, sdk.Target.image(png));
        } catch {
          throw new Error('Applitools image check failed.');
        }
      },
      async finish(cancel) {
        if (cancel) return abort();
        try {
          const result = await client.close(false);
          if (result.status === 'Passed' && !result.isNew) return;
        } catch {
          await abort();
          throw new Error('Could not finalize Applitools checks.');
        }
        throw new Error('Review new or changed visual checkpoints in Applitools Eyes.');
      },
    };
  } catch {
    await abort();
    throw new Error(
      'Cannot start Applitools. Verify the optional Images SDK and account configuration.',
    );
  }
}
