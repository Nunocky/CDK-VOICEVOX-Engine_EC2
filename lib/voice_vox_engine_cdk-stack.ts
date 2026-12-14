import * as cdk from 'aws-cdk-lib/core';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import { Construct } from 'constructs';

export class VoiceVoxEngineCdkStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const vpc = new ec2.Vpc(this, 'Vpc', {
      maxAzs: 1,
      natGateways: 0,
      subnetConfiguration: [{ name: 'Public', subnetType: ec2.SubnetType.PUBLIC }],
    });

    // No ingress: reach the engine (port 50021) via SSM port forwarding (scripts/ssm.sh port).
    const sg = new ec2.SecurityGroup(this, 'Sg', { vpc, allowAllOutbound: false });
    sg.addEgressRule(ec2.Peer.anyIpv4(), ec2.Port.tcp(80), 'HTTP');
    sg.addEgressRule(ec2.Peer.anyIpv4(), ec2.Port.tcp(443), 'HTTPS');

    // VOICEVOX Engine (https://github.com/VOICEVOX/voicevox_engine) NVIDIA image on port 50021.
    // The Deep Learning Base AMI ships the NVIDIA driver; Docker and the NVIDIA Container Toolkit are
    // installed here only if the AMI lacks them. --restart always brings the engine back after reboots.
    const userData = ec2.UserData.forLinux();
    userData.addCommands(
      'set -euxo pipefail',
      'command -v docker || dnf install -y docker',
      `command -v nvidia-ctk || {
  curl -fsSL https://nvidia.github.io/libnvidia-container/stable/rpm/nvidia-container-toolkit.repo -o /etc/yum.repos.d/nvidia-container-toolkit.repo
  dnf install -y nvidia-container-toolkit
}`,
      'nvidia-ctk runtime configure --runtime=docker',
      'systemctl enable docker',
      'systemctl restart docker',
      "docker run -d --name voicevox --restart always --gpus all -p '127.0.0.1:50021:50021' voicevox/voicevox_engine:nvidia-latest",
    );

    const instance = new ec2.Instance(this, 'Instance', {
      userData,
      userDataCausesReplacement: true, // user data only runs on first boot
      vpc,
      vpcSubnets: { subnetType: ec2.SubnetType.PUBLIC },
      securityGroup: sg,
      ssmSessionPermissions: true, // AmazonSSMManagedInstanceCore for Session Manager
      instanceType: new ec2.InstanceType('g4dn.xlarge'), // NVIDIA T4
      machineImage: ec2.MachineImage.lookup({
        name: 'Deep Learning Base AMI with Single CUDA (Amazon Linux 2023) *',
        owners: ['amazon'],
        filters: { architecture: ['x86_64'] },
      }),
      blockDevices: [{
        deviceName: '/dev/xvda',
        volume: ec2.BlockDeviceVolume.ebs(64, { volumeType: ec2.EbsDeviceVolumeType.GP3, encrypted: true }),
      }],
    });

    new cdk.CfnOutput(this, 'PublicIp', { value: instance.instancePublicIp });
    new cdk.CfnOutput(this, 'InstanceId', { value: instance.instanceId });
  }
}
