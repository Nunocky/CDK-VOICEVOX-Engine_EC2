# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Purpose

AWS CDK (TypeScript) project to run [VOICEVOX Engine](https://github.com/VOICEVOX/voicevox_engine) on AWS. Intended design per README: an EC2 instance in a **public subnet** (verification/test use only), accessed via **SSM** rather than SSH. README is in Japanese.

The stack: single-AZ VPC (public subnet only, no NAT), SG with no ingress (egress 80/443 only), one `g4dn.xlarge` on the Deep Learning Base AMI (AL2023, looked up via `MachineImage.lookup`) whose UserData ensures Docker + NVIDIA Container Toolkit and runs `voicevox/voicevox_engine:nvidia-latest` with `--gpus all`, bound to `127.0.0.1:50021`. Access is via `scripts/ssm.sh` (shell, or `port` for port forwarding), which reads the `InstanceId` stack output. `userDataCausesReplacement: true`, so UserData edits replace the instance. Modeled on the sibling project `../Irodori-TTS-CDK`.

## Commands

```bash
npm run build                 # tsc
npm test                      # jest (ts-jest, tests in test/**/*.test.ts)
npx jest -t '<test name>'     # run a single test
npx cdk synth                 # emit CloudFormation template
npx cdk diff
npx cdk deploy
npx cdk destroy
```

`cdk.json` runs the app via `ts-node` directly from `bin/voice_vox_engine_cdk.ts`, so `npm run build` is not required before synth/deploy.

## Structure

- `bin/voice_vox_engine_cdk.ts` — app entry; instantiates one stack, `VoiceVoxEngineCdkStack`. `env` comes from `CDK_DEFAULT_ACCOUNT/REGION` (needed for the AMI lookup; results cached in gitignored `cdk.context.json`).
- `lib/voice_vox_engine_cdk-stack.ts` — all infrastructure goes here.
- Imports use `aws-cdk-lib/core` (not the `aws-cdk-lib` root) for `cdk.*`.
- Tests use `aws-cdk-lib/assertions` `Template.fromStack`; jest setup includes `aws-cdk-lib/testhelpers/jest-autoclean`.
