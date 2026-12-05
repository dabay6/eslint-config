# Launch checklist: going public on npm

Run these in order, once. Merging the go-public pull request is the launch. The first npm version
is published by hand, because npm sets up a trusted publisher from a package's settings page, so
the package has to exist first. Every release after that publishes from CI through trusted
publishing, with no npm token.

## 1. biome-config is on npm

```sh
npm view @dabay6/biome-config@1.1.0 version --registry https://registry.npmjs.org/
