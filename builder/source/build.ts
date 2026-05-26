import * as ESBuild from 'esbuild'
import * as Zod from 'zod'
import * as Process from 'node:process'
import * as Path from 'node:path'
import PackageJson from '@npmcli/package-json'
import { CreateBanner } from './banner/index.js'
import { SafeInitCwd } from './utils/safe-init-cwd.js'

export type BuildOptions = {
  Minify: boolean
  UseCache: boolean
  BuildType: 'production' | 'development',
  SubscriptionUrl: string,
  Version?: string
}

export async function Build(OptionsParam?: BuildOptions): Promise<void> {
  const Options = await Zod.strictObject({
    Minify: Zod.boolean(),
    UseCache: Zod.boolean(),
    BuildType: Zod.enum(['production', 'development']),
    SubscriptionUrl: Zod.string().transform(Value => new URL(Value)).default(new URL('https://cdn.jsdelivr.net/npm/@filteringdev/newtoki-cracker@latest/dist/newtoki-cracker.user.js')),
    Version: Zod.string().optional()
  }).parseAsync(OptionsParam)

  let MatchingDomains: Set<string> = new Set<string>(['sbxh1.com', 'sbxh2.com', 'sbxh3.com', 'sbxh4.com', 'sbxh5.com', 'sbxh6.com', 'sbxh7.com', 'sbxh8.com', 'sbxh9.com', 'sbxh10.com'])

  let ProjectRoot = SafeInitCwd({ Cwd: Process.cwd(), InitCwd: Process.env.INIT_CWD })
  
  const Banner = CreateBanner({
    Version: Options.Version ?? (await PackageJson.load(ProjectRoot)).content.version ?? '0.0.0',
    BuildType: Options.BuildType ?? 'production',
    Domains: MatchingDomains,
    Name: 'newtoki-cracker',
    Namespace: 'https://github.com/FilteringDev/newtoki-cracker',
    DownloadURL: Options.SubscriptionUrl,
    UpdateURL: Options.SubscriptionUrl,
    HomepageURL: new URL('https://github.com/FilteringDev/newtoki-cracker'),
    SupportURL: new URL('https://github.com/FilteringDev/newtoki-cracker/issues'),
    License: 'MPL-2.0',
    Author: 'PiQuark6046 and contributors',
    Description: {
      en: 'newtoki-cracker blocks or neutralizes anti-adblock scripts and others on newtoki',
      ko: 'newtoki-cracker는 newtoki의 안티 애드블록 스크립트와 기타 스크립트를 차단하거나 무력화하는 유저스크립트입니다.',
    }
  })

  await ESBuild.build({
    entryPoints: [Path.resolve(ProjectRoot, 'userscript', 'source', 'index.ts')],
    bundle: true,
    minify: Options.Minify,
    format: 'iife',
    outfile: `${ProjectRoot}/dist/newtoki-cracker${Options.BuildType === 'development' ? '.dev' : ''}.user.js`,
    banner: {
      js: Banner
    },
    target: ['es2024', 'chrome119', 'firefox142', 'safari26']
  })
}
