# Yuh statement import

From Transactions, choose **Import statement**, select a Money account and a French-language, text-based Yuh PDF. Review the extracted rows, choose budgets, and import the desired entries. The PDF is processed locally in the browser and is not sent to the server. The account fingerprint and statement references are sent to the backend for duplicate checks; descriptions are sent for optional suggestions based on the user's previous budget assignments.

The import is blocked if the extracted balances do not reconcile or any row could not be parsed safely. Scanned PDFs and other bank layouts are not supported. Currency-exchange rows are excluded to avoid double-counting; foreign-currency purchases start unselected and require a verified CHF equivalent. Unselect transfers between your own accounts to avoid recording them as expenses or income. Imported transactions are marked paid. Import history can undo a batch; this soft-deletes only its imported transactions and permits reimport.

The frontend requires Node.js 22.13 or newer for `pdfjs-dist`. Run `pnpm install`, then `pnpm test:statement-parser` to exercise the parser with a synthetic statement. The matching backend changes add the import endpoint and database metadata; both applications must be updated together. The backend currently uses Hibernate schema updates at startup, so the database user needs permission to add the import table, columns and unique constraint.

For new imports, Money assigns placeholder times starting at 12:00 and decreasing in one-minute intervals to keep transactions from the same date in statement order. These times do not come from the bank; skipped entries retain their positions, so gaps may appear. Previously imported transactions keep their existing timestamps.
