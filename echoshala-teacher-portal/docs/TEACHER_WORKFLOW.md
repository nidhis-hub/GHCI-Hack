# Teacher workflow

```mermaid
stateDiagram-v2
  [*] --> Pending: draft by AI, from a sample, or by hand
  state "In Review" as Review
  state "Needs Revision" as Revision
  Pending --> Review: review starts
  Review --> Revision: request changes
  Revision --> Review: sections corrected
  Review --> Approved: every section verified, then approve
  Review --> Rejected: reject, with a reason
  Approved --> Pending: an edit starts a new version
  Rejected --> Pending: an edit starts a new version
```

The diagram shows the main path. A version can be rejected at any time before approval.

1. **Create.** In *EchoMaps > New*, choose the chapter and topic and paste the passage. The AI drafts in the background, and a second AI pass and fixed rules check the draft. If a reply does not fit the schema, it is tried again, up to `AI_MAX_ATTEMPTS` times.
2. **Read the report.** It lists each check. "No problem found" does not mean the lesson is right, and the textbook page is always "Not checked", because only a person can compare it with the book.
3. **Review.** Work through seven sections. Fix or dismiss each flag, edit where needed, and verify the section. An edit reopens the sections it touches. Unsaved changes are protected.
4. **Decide.** Approve, reject with a reason, or request changes with a comment for each section. *Submit for approval* tells other teachers, and is optional.
5. **After approval.** The version is closed and available to students at once. The server builds the lesson script and its recordings. If recording fails, the approval stands and *Make missing recordings* tries again.
6. **Later changes.** Editing an approved EchoMap starts a new version. Students keep the old one until the new one is approved. *History > Compare versions* shows the differences, and *See every edit* shows old and new values.

## Four separate states

| State | Values | Question it answers |
|---|---|---|
| Approval | Version status | Did a teacher accept the content? |
| Compilation | queued, running, complete, failed | Has the lesson been built? |
| Each recording | pending, ready, failed, unavailable | Does this sentence have audio? |
| Readiness | preparing, ready, text only | What would a student get now? |

## Students

*Learning* on a student's page shows topics, mastery, repeated mistakes, missing earlier ideas, Concept Rescue and activity.

The suggested status comes from the last 10 answers in a topic:

| Status | When |
|---|---|
| Needs basics | An earlier idea is still missing, or under 50% right |
| On track | Everything between |
| Ready for challenge | 85% or more right, from at least 5 answers |
| No suggestion | Fewer than 3 answers |

The numbers can be changed with `LEARNING_RULES`. A teacher can agree or choose another status with a reason. The teacher's choice counts, and each choice is kept.

## Work and questions

- **Assign Work:** choose a topic, an optional earlier topic to revise, instructions, a date and students. A student who has handed in work cannot be removed.
- **Student Questions:** search or filter, reply as often as needed, then mark as resolved. The AI does not answer these questions.
