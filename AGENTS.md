# Architecture rules

- Receipt extraction uses an authenticated server function and the AI Gateway SDK; raw receipt bytes are transient and never persisted, to keep financial documents out of public storage.
- Receipt imports prefill the shared transaction form only on the main account page; saving requires explicit review and a successful database response, to avoid unintended or falsely confirmed expenses.