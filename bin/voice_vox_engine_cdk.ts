#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib/core';
import { VoiceVoxEngineCdkStack } from '../lib/voice_vox_engine_cdk-stack';

const app = new cdk.App();
// env is required for the AMI lookup; uses the current CLI profile's account/region.
new VoiceVoxEngineCdkStack(app, 'VoiceVoxEngineCdkStack', {
  env: { account: process.env.CDK_DEFAULT_ACCOUNT, region: process.env.CDK_DEFAULT_REGION },
});
