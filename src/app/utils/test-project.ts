// True when the Firebase project is a test project (its id ends in "-dev"), so the app can warn
// that the data on screen is not the live outlet's.
export function isTestProject(projectId: string): boolean {
  return projectId.endsWith('-dev');
}
