/** Errors stay on the device: they go to the log only, never to a server. */
export function reportError(report: { source: string; error: unknown; route?: string }): void {
  console.warn(`[${report.source}]${report.route ? ` ${report.route}` : ''}`, report.error);
}
