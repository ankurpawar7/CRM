# [[file:AGENTS.md]]

---

## Spec-Driven Development (SDD) Process

When implementing new features, use this structured approach:

### 1. Specify (Define Requirements)
- Create a spec in `specs/<feature>.md`
- Include: What, Why, Acceptance Criteria
- Define the feature scope clearly

### 2. Plan (Design Approach)
- Break down into tasks
- Identify files to modify
- Consider edge cases

### 3. Tasks (Implementation)
- Implement each task
- Test as you go

### 4. Converge (Review & Test)
- Run tests: `npm test`
- Check build: `npm run build`
- Verify functionality

### Quick Command
Use `/speckit.specify <feature>` to start a spec-driven implementation.

### Example Spec Template
```markdown
# Feature: <Feature Name>

## What
Brief description of the feature.

## Why
Business value and user benefits.

## Acceptance Criteria
- [ ] User can <action>
- [ ] System responds with <result>
- [ ] Error handling for <scenario>

## Files to Modify
- `file1.js`
- `file2.jsx`

## Tests
- Unit test: `test-file.test.js`
- Integration test: `integration.test.js`
```
