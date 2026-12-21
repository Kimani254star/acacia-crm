# Acacia CRM – Books integration update

## Agreed ownership
- Acacia CRM owns Leads, Accounts/Contacts relationship workflow, Deals, Pipeline and sales activities.
- Acacia Books owns Quotations, Sales Orders, Invoices, Payments and Credit Notes.
- CRM displays read-only Books document data and keeps Deal links in the company-scoped CRM data.

## Changes in this package
- Added `acacia-crm-integration-fix.js` and loaded it last from `index.html`.
- Replaced the CRM Deal/Invoice editor with an opportunity-only Deal editor (expected value, probability, stage, expected close date, owner, next step and description).
- Removed the invoice-detail/export panel from Deal detail; added a Books Documents panel.
- CRM Quotations now displays only Books-sourced quotations and is read-only. Create/edit/status/line-item actions are blocked in CRM.
- Accepting a quotation in Books no longer automatically creates a CRM Deal. Users link a Books quotation to an existing Deal.
- Added a Deal-level “Link existing document” action for exact Books quotation, order or invoice numbers. Links are saved in company-scoped CRM settings.
- Books invoice/order records carrying `crmDealId` or `dealId` are automatically shown against the matching Deal.
- Disabled the generic CRM invoice pass in `acacia-bridge.js`. This prevents Deals being exported as invoices and prevents Books invoices being imported as fake Deals. The dedicated `acacia-books-crm.js` reader remains responsible for displaying Books invoices/payments/orders.
- Added a one-time migration that archives old `source: Acacia Books` invoice-shadow Deals in `DB.archivedBooksInvoiceDeals` rather than deleting them.

## Deployment and verification
1. Deploy the updated CRM folder together with the existing Books app files.
2. Sign in with a company that has the matching Books company ID.
3. Confirm the Books sync status is healthy and that `acacia_crm_books_sync.sql` has been installed in Supabase as required by the existing integration.
4. Create a quotation, sales order and invoice in Books. Refresh CRM and confirm they appear in the Books views.
5. Open a CRM Deal and use “Link existing document” to link each document by its exact Books document number. Confirm the linked documents appear under the Deal.
6. Confirm a Books invoice does not create a CRM Deal and changing invoice payment status does not change the Deal pipeline stage.
7. Test with two different company logins and confirm documents and links remain isolated.

## Important limitation
The ZIP contains application code, not the live Supabase schema or deployed RPC functions. The code is syntax-checked, but live database permissions, RPC availability, the exact Books document payload fields, and end-to-end multi-company sync must still be verified in the deployed environment. Automatic Deal linking from a Books document requires that Books persist `crmDealId` or `dealId`; otherwise use the manual Deal-level linking action.


## Automatic Books -> CRM flow (acacia-autoflow.js)
Loaded after `acacia-flow.js`. This replaces the "manual only" behaviour for leads and order deals.
- **Quotation -> Lead:** a Sent/Accepted/Expired Books quotation creates a Lead when no existing lead matches the customer (name, email or phone) and the customer has no Books invoices yet. Existing paying customers never become leads.
- **Sales order -> Deal:** every non-cancelled Books sales order without a Deal creates one, linked to its quotation (via `sourceQuoteNumber`) and lead. The lead becomes Converted. Stage follows the order status: Pending/Confirmed/Processing = Negotiation, Fulfilled/Invoiced = Closed Won. A stage a person has changed is never overwritten.
- Only documents from the last 90 days are used (`AcaciaAutoFlow.days(180)` to change). Deleted leads/deals are not recreated.
- Runs for Admin/Manager sign-ins only, never in a Salesperson-scoped view.
- Console controls: `AcaciaAutoFlow.run()`, `.off()`, `.on()`, `.days(n)`.
- `acacia-crm-integration-fix.js` is still NOT loaded from index.html (the earlier note saying it was is incorrect); it would make CRM quotations read-only and replace the Deal editor, so enable it only deliberately.
