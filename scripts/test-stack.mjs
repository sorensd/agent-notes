import assert from 'node:assert/strict'
import {mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {detect} from './stack.mjs'

const root = mkdtempSync(join(realpathSync(tmpdir()), 'stack-'))
try {
  const examples = [
    ['package.json', JSON.stringify({name:'@private/shop',scripts:{stripe:'next'},
      dependencies:{'@private/product':'latest', react:'*',next:'*'},devDependencies:{typescript:'*'},
      optionalDependencies:{'@cloudflare/workers-types':'*'},peerDependencies:{pg:'*'}}),
      'javascript nodejs react nextjs typescript cloudflare workers postgresql'],
    ['package.json', '{bad:"stripe"}', 'javascript nodejs'],
    ['package.json', JSON.stringify({dependencies:{stripe:'*'},ignored:'x'.repeat(600000)}), 'javascript nodejs'],
    ['requirements.txt', '# flask\n-r ../../secret\nDjango>=4.0\nprivate-thing\nFastAPI[all]', 'python django fastapi'],
    ['package.json', JSON.stringify({dependencies:'invalid',devDependencies:['bad']}), 'javascript nodejs'],
    ['pyproject.toml','[project]\nname="flask"\ndependencies = [\n"django>=5.1", "torch"\n]\n[project.optional-dependencies]\ndev = ["pytest>=8"]\n[dependency-groups]\nlinter = [\n"pydantic"\n]\n[tool.poetry.dependencies]\nfastapi = "*"', 'python django fastapi pydantic pytest pytorch'],
    ['Gemfile', 'gem "rails", "~> 7"\n# gem "sinatra"', 'ruby rails'],
    ['Cargo.toml', '[package]\nname = "axum"\n[dependencies]\nserde = {version="1"}\n[dependencies.tokio]\nversion = "1"', 'rust tokio serde'],
    ['go.mod', 'module private.local/team\nrequire ( // indirect block\ngithub.com/gin-gonic/gin v1.0.0\n)\nrequire gorm.io/gorm v1.0.0', 'go gin gorm'],
    ['composer.json', '{"require":{"laravel/framework":"*"},"require-dev":{"phpunit/phpunit":"*"}}', 'php laravel phpunit'],
    ['pom.xml','<dependency><artifactId>spring-boot-starter-web</artifactId></dependency>', 'java maven spring-boot'],
    ['build.gradle.kts','implementation("org.springframework.boot:spring-boot-starter")', 'gradle kotlin spring-boot'],
    ['pubspec.yaml', 'name: private\ndependencies:\n  flutter:\n    sdk: flutter\n  firebase_core: any', 'dart flutter firebase'],
    ['PrivateTeam.csproj', '', 'dotnet'],
    ['private.tf', '', 'terraform'],
    ['Chart.yaml', '', 'helm kubernetes'],
    ['Dockerfile', '', 'docker'],
    ['wrangler.jsonc', '', 'cloudflare wrangler'],
    ['tsconfig.json', '', 'typescript'],
    ['.env', 'SECRET=stripe', ''],
    ['constructor', '', ''],
    ['__proto__', '', ''],
  ]
  for (const [name, content, expected] of examples) {
    const project = mkdtempSync(join(root,'sample-'))
    writeFileSync(join(project,name),content)
    assert.deepEqual(detect(project), expected.split(' ').filter(Boolean).sort(), name)
  }
  const project = join(root,'project')
  mkdirSync(project)
  assert.deepEqual(detect(project),[])
  const external = join(root,'secret')
  writeFileSync(external,'{"dependencies":{"stripe":"*"}}')
  symlinkSync(external,join(project,'package.json'))
  symlinkSync(external,join(project,'private.tf'))
  mkdirSync(join(project,'Dockerfile'))
  assert.deepEqual(detect(project),[])
  writeFileSync(join(project,'tsconfig.json'),'')
  symlinkSync(project,join(root,'alias'),'dir')
  assert.deepEqual(detect(join(root,'alias')),[])
  mkdirSync(join(project,'nested'))
  writeFileSync(join(project,'nested','Cargo.toml'),'')
  assert.deepEqual(detect(join(root,'alias','nested')),['rust'])
  // Monorepo detection: declared workspaces + conventional subdirs, skipping symlinks.
  const mono=join(root,'monorepo')
  mkdirSync(join(mono,'apps','web'),{recursive:true})
  mkdirSync(join(mono,'packages','db'),{recursive:true})
  mkdirSync(join(mono,'backend'),{recursive:true})
  mkdirSync(join(mono,'custom-svc'),{recursive:true})
  writeFileSync(join(mono,'package.json'),JSON.stringify({private:true,workspaces:['apps/*','custom-svc']}))
  writeFileSync(join(mono,'apps','web','package.json'),JSON.stringify({dependencies:{next:'*',react:'*'}}))
  writeFileSync(join(mono,'packages','db','package.json'),JSON.stringify({dependencies:{'drizzle-orm':'*'}}))
  writeFileSync(join(mono,'backend','requirements.txt'),'Django>=5.1')
  writeFileSync(join(mono,'custom-svc','wrangler.toml'),'')
  symlinkSync(join(root,'project'),join(mono,'apps','linked'),'dir')
  assert.deepEqual(detect(mono),['cloudflare','django','drizzle','javascript','nextjs','nodejs','python','react','wrangler'])
  assert.deepEqual(detect(join(root,'missing')),[])
  console.log('Stack detection passed for',examples.length,'fixtures plus symlink and missing project checks')
} finally {
  rmSync(root,{recursive:true,force:true})
}
