// Single source of truth for submission identity, revision and initial route.
export const STUDENT_NUMBER = '30213';
export const SUBMISSION_PROJECTS = {
  clinic: {
    appName: '병원진료예약앱',
    defaultVersion: 1,
    variants: [
      { version: 0, stagePath: 'clinic/first.html', initialRoute: 'welcome', bundle: 'clinic', title:'초기안' },
      { version: 1, stagePath: 'clinic/index.html', initialRoute: 'welcome', bundle: 'clinic', title:'디자인 개선' }
    ]
  },
  kiosk: {
    appName: '키오스크기차발매기',
    defaultVersion: 0,
    variants: [{ version: 0, stagePath: 'kiosk-01.html', legacy: 'korail.html', initialRoute: 'home', bundle: 'korail' }]
  },
  harugyeol: {
    appName: '식단운동기록앱',
    landingPath: 'harugyeol/index.html',
    defaultVersion: 3,
    variants: [
      { version: 0, stagePath: 'harugyeol/stage-1.html', legacy: 'harugyeol-v0.html', initialRoute: 'stage-1', bundle: 'harugyeol' },
      { version: 1, stagePath: 'harugyeol/stage-2.html', legacy: 'harugyeol-v1.html', initialRoute: 'stage-2', bundle: 'harugyeol' },
      { version: 2, stagePath: 'harugyeol/stage-3.html', initialRoute: 'stage-3', bundle: 'experience', title:'사용자 편의 개선' },
      { version: 3, stagePath: 'harugyeol/stage-4.html', initialRoute: 'stage-4', bundle: 'experience', title:'완성본' }
    ]
  }
};
export function submissionFilename(studentNumber, appName, version) {
  if (!/^\d{5}$/.test(String(studentNumber))) throw new Error('Invalid student number');
  if (typeof appName !== 'string' || !appName.trim() || /[\\/:*?"<>|_\s]/u.test(appName)) throw new Error('Invalid submission app name');
  if (!Number.isSafeInteger(version) || version < 0) throw new Error('Invalid submission revision');
  return `${studentNumber}_${appName}_v${version}.html`;
}
export function submissionEntries(projects = SUBMISSION_PROJECTS, studentNumber = STUDENT_NUMBER) {
  const entries = [];
  const names = new Set();
  for (const [id, project] of Object.entries(projects)) {
    const versions = new Set();
    for (const variant of project.variants) {
      if (versions.has(variant.version)) throw new Error('Duplicate revision: ' + id);
      versions.add(variant.version);
      const filename = submissionFilename(studentNumber, project.appName, variant.version);
      if (names.has(filename)) throw new Error('Duplicate submission filename: ' + filename);
      names.add(filename);
      entries.push({ ...variant, id, appName: project.appName, filename, href: '/submission/' + encodeURIComponent(filename) });
    }
    if (!versions.has(project.defaultVersion)) throw new Error('Invalid default revision: ' + id);
  }
  return entries;
}
export function submissionFor(id, stagePath) {
  const project = SUBMISSION_PROJECTS[id];
  if (!project) return undefined;
  const entries = submissionEntries().filter(entry => entry.id === id);
  return entries.find(entry => entry.stagePath === stagePath) ??
    (stagePath === project.landingPath ? entries.find(entry => entry.version === project.defaultVersion) : undefined);
}
