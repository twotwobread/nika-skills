import { readFile, writeFile, mkdtemp, mkdir, rm, stat, realpath } from 'node:fs/promises';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const artifacts = JSON.parse(await readFile(join(root, 'dist/artifacts.json'), 'utf8'));
const targets = JSON.parse(await readFile(join(root, 'npm/nika-skills/bin/targets.json'), 'utf8'));
const target = targets[`${process.platform}-${process.arch}`];
assert.ok(target, `No native package test target for ${process.platform}/${process.arch}`);
assert.deepEqual(artifacts.map(a => a.name).sort(), ['@suyoung9137/nika-skills', ...Object.values(targets).map(t => t.package)].sort());
const temp = await mkdtemp(join(tmpdir(), 'nika-skills-package-'));
try {
  const project = join(temp, 'unrelated-project');
  const home = join(temp, 'home');
  await mkdir(project); await mkdir(home);
  await writeFile(join(project, 'package.json'), JSON.stringify({ private: true }));
  const env = {
    ...process.env, HOME: home, XDG_CONFIG_HOME: join(home, 'config'), npm_config_cache: join(temp, 'npm-cache'),
    npm_config_offline: 'true', npm_config_update_notifier: 'false', npm_config_audit: 'false'
  };
  const packed = artifacts.filter(a => a.name === '@suyoung9137/nika-skills' || a.name === target.package).map(a => join(root, 'dist', a.file));
  execFileSync('npm', ['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', ...packed], { cwd: project, env, stdio: 'inherit' });
  const version = artifacts.find(a => a.name === '@suyoung9137/nika-skills').version;
  const output = execFileSync('npx', ['--offline', '--no-install', 'nika-skills', '--version'], { cwd: project, env, encoding: 'utf8' });
  assert.ok(output.includes(version), `Expected version ${version}`);
  const launcher = join(project, 'node_modules/.bin/nika-skills');
  for (const [args, code] of [[['--help'], 0], [['--invalid'], 2], [['init'], 2]]) {
    const result = spawnSync(launcher, args, { cwd: project, env, encoding: 'utf8', timeout: 10000 });
    assert.equal(result.status, code, result.stderr);
  }
  const vault = join(temp, '한글 Vault');
  const args = ['init', '--vault', vault, '--create'];
  for (let i = 0; i < 2; i++) {
    execFileSync('npx', ['--offline', '--no-install', 'nika-skills', ...args], { cwd: project, env, stdio: 'inherit' });
  }
  const configDir = process.platform === 'darwin' ? join(home, 'Library/Application Support') : join(home, 'config');
  assert.equal(JSON.parse(await readFile(join(configDir, 'nika-skills/config.json'), 'utf8')).vault_path, vault);
  assert.ok((await stat(join(vault, 'templates/learning-note.md'))).isFile());
  const skill = join(home, '.agents/skills/learning-capture');
  for (const file of ['SKILL.md', 'binding.json', 'scripts/capture.mjs', '.nika-skills.json', 'references/session-guidance.md']) {
    assert.ok((await stat(join(skill, file))).isFile());
  }
  for (const path of [
    'career/references/design-sources.md', 'career/scripts/check-design.mjs',
    'write-resume/assets/resume-profile.png', 'write-resume/assets/resume-project.png',
    'write-portfolio/assets/portfolio-overview.png', 'write-portfolio/assets/portfolio-decision.png',
    'write-portfolio/assets/portfolio-results.png', 'write-portfolio/assets/visuals.json',
    'write-portfolio/assets/conversion.drawio', 'write-portfolio/assets/conversion.svg',
    'architecture-diagram/references/layout-selection.md',
    ...['system-overview', 'deployment', 'control-loop', 'parallel-processing',
      'before-after', 'shared-resource', 'data-pipeline'].flatMap(name =>
      ['drawio','svg'].map(ext => 'architecture-diagram/assets/' + name + '.' + ext))
  ]) {
    assert.deepEqual(await readFile(join(home,'.agents/skills',path)), await readFile(join(root,'skills',path)), path);
  }
  const shared = join(home, '.agents/skills');
  const checkWorkflow = async () => {
    for (const file of ['verify/SKILL.md', 'verify/assets/VERIFY.md', 'verify/references/report.md', 'verify/references/execution.md',
      'project-collaboration/SKILL.md', 'project-collaboration/scripts/notify.mjs', 'verify/scripts/check.mjs', 'project-coordinator/SKILL.md', 'project-coordinator/references/paseo.md',
      'project-coordinator/references/reporting.md', 'project-coordinator/references/visualization.md',
      'project-coordinator/assets/progress-report.md', 'project-coordinator/assets/decision-report.md',
      'project-coordinator/assets/completion-report.md']) {
      assert.deepEqual(await readFile(join(shared, file)), await readFile(join(root, 'skills', file)));
    }
  };
  await checkWorkflow();
  // Opt in to real local CLI integration separately from offline package tests.
  if (process.env.NIKA_TEST_PASEO === '1') {
    const local = {cwd: project, encoding: 'utf8', env: {
      PATH: env.PATH, HOME: home, XDG_CONFIG_HOME: env.XDG_CONFIG_HOME,
      PASEO_HOME: join(temp, 'Paseo 한글 #'), LANG: env.LANG
    }};
    const key = 'daemon.agentProfiles';
    const readProfiles = () => JSON.parse(execFileSync('paseo', ['daemon', 'config', 'get', key], local)).value;
    const writeProfiles = value => execFileSync('paseo', ['daemon', 'config', 'set', key, JSON.stringify(value)], local);
    const prior = {id: 'existing', name: 'My profile', provider: 'codex', notes: 'keep $() 한글'};
    const coordinator = JSON.parse(await readFile(join(root, 'templates/coordinator-profile.json'), 'utf8'));
    writeProfiles([prior]);
    const register = () => execFileSync(launcher, [...args, '--paseo-profile'], local);
    register();
    assert.deepEqual(readProfiles(), [prior, coordinator]);
    const edited = [prior, {...coordinator, systemPrompt: 'my local prompt'}];
    writeProfiles(edited);
    register();
    execFileSync(launcher, ['update'], local);
    assert.deepEqual(readProfiles(), edited);
    console.log('Local Paseo Coordinator registration and edit preservation: OK');
  }
  const explanationSkills = ['architecture-diagram', 'technical-explainer'];
  const checkExplanationSkills = async () => {
    for (const name of explanationSkills) {
      for (const file of ['SKILL.md', 'references/examples.md']) {
        assert.equal(await readFile(join(shared, name, file), 'utf8'), await readFile(join(root, 'skills', name, file), 'utf8'));
      }
    }
  };
  await checkExplanationSkills();
  const career = join(home, '.agents/skills/career');
  const checkCareer = async () => {
    for (const file of ['SKILL.md', 'scripts/plan.mjs']) {
      const path = join('skills/apply-job', file);
      assert.equal(await readFile(join(home, '.agents', path), 'utf8'), await readFile(join(root, path), 'utf8'));
    }
    for (const file of ['SKILL.md', 'assets/jd-snapshot.md', 'assets/jd-analysis.md']) {
      const path = join('skills/analyze-job-description', file);
      assert.equal(await readFile(join(home, '.agents', path), 'utf8'), await readFile(join(root, path), 'utf8'));
    }
    for (const file of ['SKILL.md', 'assets/portrait.typ', 'assets/components.typ', 'assets/project-template.md']) {
      assert.equal(await readFile(join(home, '.agents/skills/write-portfolio', file), 'utf8'), await readFile(join(root, 'skills/write-portfolio', file), 'utf8'));
    }
    for (const file of ['SKILL.md', 'assets/resume.typ']) {
      assert.equal(await readFile(join(home, '.agents/skills/write-resume', file), 'utf8'), await readFile(join(root, 'skills/write-resume', file), 'utf8'));
    }
    for (const file of [
      'SKILL.md', 'scripts/bundle.mjs', 'scripts/render.mjs', 'scripts/observe.mjs', 'scripts/evidence.mjs', 'scripts/jobs.mjs',
      'references/render.md', 'references/evidence.md', 'references/author.md', 'references/jobs.md',
      ...['brief', 'evidence', 'portfolio', 'resume', 'review'].map(name => `assets/author-${name}.md`)
    ]) {
      assert.equal(await readFile(join(career, file), 'utf8'), await readFile(join(root, 'skills/career', file), 'utf8'));
    }
  };
  await checkCareer();
  const lookup = join(home, '.agents/skills/knowledge-lookup');
  const materials = join(home, '.agents/skills/build-learning-materials');
  assert.equal(await readFile(join(materials, 'SKILL.md'), 'utf8'), await readFile(join(root, 'skills/build-learning-materials/SKILL.md'), 'utf8'));
  const course = join(project, 'authored-course');
  const created = spawnSync(process.execPath, [join(materials, 'scripts/create-course.mjs'), course, 'technical'], { cwd: project, env, encoding: 'utf8' });
  assert.equal(created.status, 0, created.stderr);
  const built = spawnSync('python3', ['-B', join(course, 'studio/build.py'), join(course, 'source'), join(course, 'preview')], { cwd: project, env, encoding: 'utf8' });
  assert.equal(built.status, 0, built.stderr);
  assert.ok((await stat(join(course, 'preview/index.html'))).isFile());
  const originalDraft = await readFile(join(course, 'source/lesson.json'), 'utf8');
  assert.equal(await readFile(join(lookup, 'SKILL.md'), 'utf8'), await readFile(join(root, 'skills/knowledge-lookup/SKILL.md'), 'utf8'));
  const capture = join(skill, 'scripts/capture.mjs');
  const resolved = spawnSync(process.execPath, [capture, '--vault'], { cwd: project, env, encoding: 'utf8', timeout: 10000 });
  assert.equal(resolved.status, 0, resolved.stderr);
  assert.deepEqual(JSON.parse(resolved.stdout), { vault_path: await realpath(vault) });
  const note = '# 설치 검증 노트\n\n근거: 로컬 패키지 테스트.\n';
  const captured = spawnSync(process.execPath, [capture], { cwd: project, env, input: note, encoding: 'utf8', timeout: 10000 });
  assert.equal(captured.status, 0, captured.stderr);
  const notePath = JSON.parse(captured.stdout).path;
  assert.equal(await realpath(dirname(notePath)), await realpath(join(vault, 'sessions')));
  assert.equal(await readFile(notePath, 'utf8'), note);
  for (const file of ['SKILL.md', 'scripts/capture.mjs', 'references/session-guidance.md']) {
    assert.equal(await readFile(join(skill, file), 'utf8'), await readFile(join(root, 'skills/learning-capture', file), 'utf8'));
  }
  const run = args => spawnSync(launcher, args, { cwd: project, env, encoding: 'utf8', timeout: 10000 });
  // Exercise a one-skill prior bundle with a real previous-file hash.
  const priorSkill = '# Prior release\n';
  const manifestPath = join(skill, '.nika-skills.json');
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  manifest.files['SKILL.md'] = createHash('sha256').update(priorSkill).digest('hex');
  await writeFile(join(skill, 'SKILL.md'), priorSkill);
  await writeFile(manifestPath, JSON.stringify(manifest));
  for (const name of ['verify', 'project-coordinator', 'project-collaboration']) await rm(join(shared, name), {recursive: true});
  for (const name of explanationSkills) await rm(join(shared, name), { recursive: true });
  await rm(lookup, { recursive: true });
  await rm(materials, { recursive: true });
  await rm(join(home, '.agents/skills/write-resume'), { recursive: true });
  await rm(join(home, '.agents/skills/write-portfolio'), { recursive: true });
  await rm(join(home, '.agents/skills/analyze-job-description'), { recursive: true });
  await rm(join(home, '.agents/skills/apply-job'), { recursive: true });
  await rm(career, { recursive: true });
  const updated = run(['update']);
  assert.equal(updated.status, 0, updated.stderr);
  await checkWorkflow();
  const plan = join(temp, 'plan.json');
  const results = join(temp, 'results.json');
  await writeFile(plan, JSON.stringify({target: version, required: ['capture']}));
  await writeFile(join(temp, 'capture.md'), await readFile(notePath));
  await writeFile(results, JSON.stringify([{
    target: version, id: 'capture', status: 'PASS', observed: note, evidence: 'capture.md'
  }]));
  const summary = execFileSync(process.execPath, [join(shared, 'verify/scripts/check.mjs'), plan, results], {cwd: project, env});
  assert.deepEqual(JSON.parse(summary), { ready: true, pending: [] });
  const statuses = JSON.parse(run(['status']).stdout);
  await checkExplanationSkills();
  assert.deepEqual(statuses.map(s => s.name).sort(), ['analyze-job-description', 'apply-job', 'architecture-diagram', 'build-learning-materials', 'career', 'knowledge-lookup', 'learning-capture', 'project-collaboration', 'project-coordinator', 'technical-explainer', 'verify', 'write-portfolio', 'write-resume']);
  await checkCareer();
  for (const file of ['project-collaboration/SKILL.md', 'project-collaboration/scripts/notify.mjs', 'verify/scripts/check.mjs', 'verify/assets/VERIFY.md', 'project-coordinator/SKILL.md',
    'project-coordinator/assets/completion-report.md']) {
    const path = join(shared, file);
    const original = await readFile(path);
    await writeFile(path, 'local workflow edit');
    assert.equal(run(['update']).status, 1);
    assert.equal(await readFile(path, 'utf8'), 'local workflow edit');
    await writeFile(path, original);
  }
  const originalCareer = await readFile(join(career, 'SKILL.md'), 'utf8');
  await writeFile(join(career, 'SKILL.md'), 'local career customization');
  assert.equal(JSON.parse(run(['status']).stdout).find(s => s.name === 'career').state, 'modified');
  assert.equal(run(['update']).status, 1);
  assert.equal(await readFile(join(career, 'SKILL.md'), 'utf8'), 'local career customization');
  await writeFile(join(career, 'SKILL.md'), originalCareer);
  assert.equal(await readFile(join(materials, 'SKILL.md'), 'utf8'), await readFile(join(root, 'skills/build-learning-materials/SKILL.md'), 'utf8'));
  assert.equal(await readFile(join(course, 'source/lesson.json'), 'utf8'), originalDraft);
  // Installed authoring assets receive the same local-edit protection as skills.
  const builder = join(materials, 'assets/studio/build.py');
  const bundledBuilder = await readFile(builder, 'utf8');
  await writeFile(builder, bundledBuilder + '\n# local customization\n');
  assert.equal(JSON.parse(run(['status']).stdout).find(s => s.name === 'build-learning-materials').state, 'modified');
  assert.equal(run(['update']).status, 1);
  assert.equal(await readFile(builder, 'utf8'), bundledBuilder + '\n# local customization\n');
  await writeFile(builder, bundledBuilder);
  assert.ok(statuses.every(s => s.state === 'current'));
  assert.equal(await readFile(join(skill, 'SKILL.md'), 'utf8'), await readFile(join(root, 'skills/learning-capture/SKILL.md'), 'utf8'));
  assert.equal(await readFile(join(lookup, 'SKILL.md'), 'utf8'), await readFile(join(root, 'skills/knowledge-lookup/SKILL.md'), 'utf8'));
  const bindingBefore = await readFile(join(skill, 'binding.json'), 'utf8');
  const originalSkill = await readFile(join(skill, 'SKILL.md'), 'utf8');
  await writeFile(join(skill, 'SKILL.md'), 'local customization');
  assert.equal(JSON.parse(run(['status']).stdout).find(s => s.name === 'learning-capture').state, 'modified');
  assert.equal(run(['update']).status, 1);
  assert.equal(await readFile(join(skill, 'SKILL.md'), 'utf8'), 'local customization');
  assert.equal(await readFile(join(skill, 'binding.json'), 'utf8'), bindingBefore);
  await writeFile(join(skill, 'SKILL.md'), originalSkill);
  const alias = join(project, 'node_modules/.bin/learning-wiki');
  assert.equal(spawnSync(alias, ['--version'], { cwd: project, env }).status, 0);

  // Simulate an existing learning-wiki install: reuse the original config and
  // binding in place, adopt identical untracked skill files, then run wiki init.
  await rm(join(skill, '.nika-skills.json'));
  const legacyConfig = join(configDir, 'learning-wiki/config.json');
  await mkdir(dirname(legacyConfig), { recursive: true });
  await writeFile(legacyConfig, await readFile(join(configDir, 'nika-skills/config.json')));
  await rm(join(configDir, 'nika-skills/config.json'));
  await writeFile(join(skill, 'binding.json'), JSON.stringify({ config_path: legacyConfig }));
  const legacyBinding = await readFile(join(skill, 'binding.json'), 'utf8');
  assert.equal(run(['update']).status, 0);
  assert.equal(await readFile(join(skill, 'binding.json'), 'utf8'), legacyBinding);
  // init's generated binding is formatted; match the historical install format.
  await writeFile(join(skill, 'binding.json'), JSON.stringify({ config_path: legacyConfig }, null, 2) + '\n');
  const migrated = run(['wiki', 'init', '--vault', vault]);
  assert.equal(migrated.status, 0, migrated.stderr);
  assert.equal(JSON.parse(await readFile(join(skill, 'binding.json'), 'utf8')).config_path, legacyConfig);
  assert.equal(await stat(join(configDir, 'nika-skills/config.json')).then(() => true, e => { if (e.code === 'ENOENT') return false; throw e; }), false);
  console.log('Packed install + capture + safe update + legacy config/CLI compatibility: OK');
} finally {
  await rm(temp, { recursive: true, force: true });
}
