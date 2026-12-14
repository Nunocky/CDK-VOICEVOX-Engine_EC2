import * as cdk from 'aws-cdk-lib/core';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { VoiceVoxEngineCdkStack } from '../lib/voice_vox_engine_cdk-stack';

test('EC2 runs VOICEVOX container, SSM only, no ingress', () => {
  const t = Template.fromStack(new VoiceVoxEngineCdkStack(new cdk.App(), 'TestStack', {
    env: { account: '123456789012', region: 'us-east-1' },
  }));

  t.hasResourceProperties('AWS::EC2::Instance', {
    InstanceType: 'g4dn.xlarge',
    KeyName: Match.absent(),
    BlockDeviceMappings: [{ DeviceName: '/dev/xvda', Ebs: { VolumeSize: 64, VolumeType: 'gp3' } }],
  });
  t.hasResourceProperties('AWS::EC2::SecurityGroup', {
    SecurityGroupIngress: Match.absent(),
    SecurityGroupEgress: [
      { CidrIp: '0.0.0.0/0', FromPort: 80, ToPort: 80, IpProtocol: 'tcp' },
      { CidrIp: '0.0.0.0/0', FromPort: 443, ToPort: 443, IpProtocol: 'tcp' },
    ],
  });
  const userData = JSON.stringify(t.findResources('AWS::EC2::Instance'));
  expect(userData).toContain('--gpus all');
  expect(userData).toContain('voicevox/voicevox_engine:nvidia-latest');
  t.resourceCountIs('AWS::EC2::NatGateway', 0);
  t.hasResourceProperties('AWS::IAM::Role', {
    ManagedPolicyArns: [{ 'Fn::Join': ['', ['arn:', { Ref: 'AWS::Partition' }, ':iam::aws:policy/AmazonSSMManagedInstanceCore']] }],
  });
});
