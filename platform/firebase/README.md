# Firebase

[Platforms](../README.md) · [Official skills and setup](https://github.com/firebase/agent-skills) · [Review before installing](../README.md#read-before-installing)

## Client data, access rules and emulators

Choose the [Firebase skill](https://firebase.google.com/docs/ai-assistance/agent-skills)
for the actual service and edition, such as `firebase-auth-basics`,
`firebase-firestore-standard` or `firebase-firestore-enterprise-native-mode`.
Resolve project aliases and emulator connections before seeding. Fail local fixture
setup if a write could reach a live project.

Test document reads, list queries and protected-field changes for anonymous users,
owners and removed collaborators. Test privileged server handlers separately.

Queue a write offline and revoke permission before reconnecting. Make rejection
visible and isolate private data during account changes. See [identity](../../security/identity.md).
