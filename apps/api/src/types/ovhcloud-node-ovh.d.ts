declare module '@ovhcloud/node-ovh' {
  type OvhClient = {
    requestPromised: (method: string, path: string, data?: unknown) => Promise<unknown>;
  };
  function ovh(opts: Record<string, string>): OvhClient;
  export = ovh;
}
