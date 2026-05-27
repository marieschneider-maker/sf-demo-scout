import { LightningElement, track, wire } from 'lwc';
import { NavigationMixin } from 'lightning/navigation';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import getVisitList from '@salesforce/apex/AntechVisitPlannerCtrl.getVisitList';
import logVisit from '@salesforce/apex/AntechVisitPlannerCtrl.logVisit';
import scheduleVisitOnDate from '@salesforce/apex/AntechVisitPlannerCtrl.scheduleVisitOnDate';
import { refreshApex } from '@salesforce/apex';
import getEmailDraft from '@salesforce/apex/AntechMeetingRequestCtrl.getEmailDraft';
import sendMeetingEmail from '@salesforce/apex/AntechMeetingRequestCtrl.sendMeetingEmail';

export default class AntechVisitPlanner extends NavigationMixin(LightningElement) {
    @track _priorityFilter  = '';
    @track _segmentFilter   = '';
    @track _productFilter   = '';
    @track _minSpendFilter  = '';
    @track _resetFilter     = '';
    @track showScheduleModal   = false;
    @track scheduleAccountId   = null;
    @track scheduleAccountName = '';
    @track scheduleTime        = '09:00';
    @track scheduleDate        = new Date().toISOString().slice(0, 10);

    @track showEmailModal      = false;
    @track emailAccountId      = null;
    @track emailAccountName    = '';
    @track emailSubject        = '';
    @track emailBody           = '';
    @track emailSending        = false;
    @track emailLoadError      = null;

    _wiredVisitsResult;

    @wire(getVisitList, {
        segmentFilter:  '$_segmentFilter',
        productFilter:  '$_productFilter',
        priorityFilter: '$_priorityFilter',
        minSpendFilter: '$_minSpendFilter'
    })
    wiredVisits(result) {
        this._wiredVisitsResult = result;
    }

    // ── Filter value getters (needed by HTML bindings) ───────────────────────
    get priorityFilter()  { return this._priorityFilter; }
    get segmentFilter()   { return this._segmentFilter; }
    get productFilter()   { return this._productFilter; }
    get minSpendFilter()  { return this._minSpendFilter; }
    get resetFilter()     { return this._resetFilter; }

    // ── Filter options ────────────────────────────────────────────────────────

    get priorityOptions() {
        return [
            { label: 'All Priorities', value: '' },
            { label: 'High',           value: 'High' },
            { label: 'Medium',         value: 'Medium' },
            { label: 'Low',            value: 'Low' }
        ];
    }

    get segmentOptions() {
        return [
            { label: 'All Segments',       value: '' },
            { label: 'Solo Practice',      value: 'Solo Practice' },
            { label: 'Small Practice',     value: 'Small Practice' },
            { label: 'Clinic Chain',       value: 'Clinic Chain' }
        ];
    }

    get productOptions() {
        return [
            { label: 'All Products', value: '' },
            { label: 'Signia',       value: 'Signia' },
            { label: 'Widex',        value: 'Widex' },
            { label: 'Rexton',       value: 'Rexton' },
            { label: 'Catalyst',     value: 'Catalyst' },
            { label: 'SediVue',      value: 'SediVue' },
            { label: 'X-Ray',        value: 'X-Ray' },
            { label: 'VetOS',        value: 'VetOS' }
        ];
    }

    get minSpendOptions() {
        return [
            { label: 'All Spend',  value: '' },
            { label: '€10K+',      value: '10000' },
            { label: '€20K+',      value: '20000' },
            { label: '€50K+',      value: '50000' },
            { label: '€100K+',     value: '100000' }
        ];
    }

    get resetOptions() {
        return [
            { label: 'All Reset Contracts', value: '' },
            { label: '↑ Above contracted volume', value: 'above' },
            { label: '≈ On target',               value: 'on' },
            { label: '↓ Below contracted volume', value: 'below' }
        ];
    }

    // ── Computed getters ─────────────────────────────────────────────────────

    get visitRows() {
        const data = this._wiredVisitsResult && this._wiredVisitsResult.data;
        if (!data) return [];
        const currentMonth = new Date().getMonth() + 1;
        return data.filter(visit => {
            if (!this._resetFilter) return true;
            const ratio = visit.resetISTRatio;
            if (ratio == null) return false;
            const annualised = Math.round((ratio / currentMonth) * 12);
            if (this._resetFilter === 'above') return annualised >= 105;
            if (this._resetFilter === 'on')    return annualised >= 90 && annualised < 105;
            if (this._resetFilter === 'below') return annualised < 90;
            return true;
        }).map(visit => {
            // Priority dot class
            let priorityDotClass = 'priority-dot ';
            if (visit.visitPriority === 'High')        { priorityDotClass += 'priority-dot_high'; }
            else if (visit.visitPriority === 'Medium') { priorityDotClass += 'priority-dot_medium'; }
            else                                        { priorityDotClass += 'priority-dot_low'; }

            // Urgency class
            let urgencyClass;
            if (visit.daysUntilExpiry != null && visit.daysUntilExpiry <= 90)       { urgencyClass = 'urgency-text_alert'; }
            else if (visit.daysUntilExpiry != null && visit.daysUntilExpiry <= 180) { urgencyClass = 'urgency-text_warn'; }
            else                                                                     { urgencyClass = 'urgency-text_ok'; }

            // Renewal label — clear text instead of cryptic "34d"
            let renewalLabel = null;
            if (visit.daysUntilExpiry != null && visit.daysUntilExpiry <= 180) {
                renewalLabel = `Renews in ${visit.daysUntilExpiry} days`;
            }

            // Spend label
            const spendLabel = visit.annualSpend != null
                ? `€${(visit.annualSpend / 1000).toFixed(0)}K`
                : '—';

            // Signal badge — consumption data overrides renewal status when available
            let renewalStatus = visit.renewalStatus;
            let renewalBadgeClass = 'renewal-badge ';
            if (visit.resetISTRatio != null) {
                const annualised = Math.round((visit.resetISTRatio / currentMonth) * 12);
                if (annualised >= 105) {
                    renewalStatus     = 'Upsell';
                    renewalBadgeClass += 'renewal-badge_upsell';
                } else if (annualised >= 90) {
                    renewalStatus     = 'On Target';
                    renewalBadgeClass += 'renewal-badge_ok';
                } else {
                    renewalStatus     = 'At Risk';
                    renewalBadgeClass += 'renewal-badge_atrisk';
                }
            } else if (visit.renewalStatus === 'At Risk')            { renewalBadgeClass += 'renewal-badge_atrisk'; }
              else if (visit.renewalStatus === 'Expiring Soon')       { renewalBadgeClass += 'renewal-badge_expiring'; }
              else                                                     { renewalBadgeClass += 'renewal-badge_ok'; }


            // Maps URL
            const street     = visit.street     || '';
            const postalCode = visit.postalCode  || '';
            const city       = visit.city        || '';
            const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                `${street} ${postalCode} ${city}`.trim()
            )}`;

            const scheduleVariant = visit.scheduledToday ? 'brand' : 'border-filled';

            let resetVolumeLabel = null, resetVolumeClass = 'reset-vol-tag';
            if (visit.resetISTRatio != null) {
                const annualised = Math.round((visit.resetISTRatio / currentMonth) * 12);
                if (annualised >= 105) {
                    resetVolumeLabel = `↑ ${annualised}% of contracted volume`;
                    resetVolumeClass += ' reset-vol-tag_above';
                } else if (annualised >= 90) {
                    resetVolumeLabel = `≈ ${annualised}% of contracted volume`;
                    resetVolumeClass += ' reset-vol-tag_on';
                } else {
                    resetVolumeLabel = `↓ ${annualised}% of contracted volume`;
                    resetVolumeClass += ' reset-vol-tag_below';
                }
            }

            return Object.assign({}, visit, {
                priorityDotClass,
                urgencyClass,
                renewalLabel,
                spendLabel,
                renewalStatus,
                renewalBadgeClass,
                mapsUrl,
                scheduleVariant,
                resetVolumeLabel,
                resetVolumeClass
            });
        });
    }

    get visitCount() {
        const data = this._wiredVisitsResult && this._wiredVisitsResult.data;
        return data ? data.length : 0;
    }

    get isLoading() {
        return !this._wiredVisitsResult || (
            !this._wiredVisitsResult.data && !this._wiredVisitsResult.error
        );
    }

    get isEmpty() {
        const data = this._wiredVisitsResult && this._wiredVisitsResult.data;
        return !!data && data.length === 0;
    }

    // ── Handlers ─────────────────────────────────────────────────────────────

    handleAccountClick(evt) {
        evt.preventDefault();
        const accountId = evt.currentTarget.dataset.id;
        this[NavigationMixin.Navigate]({
            type: 'standard__recordPage',
            attributes: { recordId: accountId, actionName: 'view' }
        });
    }

    handleScheduleClick(evt) {
        this.scheduleAccountId   = evt.currentTarget.dataset.id;
        this.scheduleAccountName = evt.currentTarget.dataset.name;
        this.scheduleTime        = '09:00';
        this.scheduleDate        = new Date().toISOString().slice(0, 10);
        this.showScheduleModal   = true;
    }

    handleTimeChange(evt) {
        this.scheduleTime = evt.target.value;
    }

    handleDateChange(evt) {
        this.scheduleDate = evt.target.value;
    }

    handleScheduleCancel() {
        this.showScheduleModal = false;
    }

    handleScheduleConfirm() {
        scheduleVisitOnDate({
            accountId:   this.scheduleAccountId,
            accountName: this.scheduleAccountName,
            visitTime:   this.scheduleTime,
            visitDate:   this.scheduleDate
        })
        .then(() => {
            this.showScheduleModal = false;
            const today = new Date().toISOString().slice(0, 10);
            const dateLabel = this.scheduleDate === today ? "today's" : this.scheduleDate;
            this.dispatchEvent(new ShowToastEvent({
                title:   'Visit planned',
                message: `${this.scheduleAccountName} added to ${dateLabel} route.`,
                variant: 'success'
            }));
            return refreshApex(this._wiredVisitsResult);
        })
        .catch(error => {
            this.dispatchEvent(new ShowToastEvent({
                title:   'Error',
                message: error?.body?.message || 'Could not schedule visit.',
                variant: 'error'
            }));
        });
    }

    handleFilterChange(evt) {
        const filterType = evt.target.dataset.filter;
        const value      = evt.detail.value;
        if (filterType === 'priority') {
            this._priorityFilter = value;
        } else if (filterType === 'segment') {
            this._segmentFilter = value;
        } else if (filterType === 'product') {
            this._productFilter = value;
        } else if (filterType === 'minSpend') {
            this._minSpendFilter = value;
        } else if (filterType === 'reset') {
            this._resetFilter = value;
        }
    }

    handleLogVisit(evt) {
        const accountId = evt.currentTarget.dataset.id;
        logVisit({ accountId })
            .then(() => {
                this.dispatchEvent(new ShowToastEvent({
                    title:   'Visit logged',
                    message: 'Last visit date updated.',
                    variant: 'success'
                }));
                return refreshApex(this._wiredVisitsResult);
            })
            .catch(error => {
                this.dispatchEvent(new ShowToastEvent({
                    title:   'Error',
                    message: error.body ? error.body.message : 'Could not log visit.',
                    variant: 'error'
                }));
            });
    }

    handleNavigate(evt) {
        const accountId = evt.currentTarget.dataset.id;
        const row = this.visitRows.find(v => v.id === accountId);
        if (row && row.mapsUrl) {
            window.open(row.mapsUrl, '_blank');
        }
    }

    handleEmailClick(evt) {
        this.emailAccountId   = evt.currentTarget.dataset.id;
        this.emailAccountName = evt.currentTarget.dataset.name;
        this.emailSubject     = '';
        this.emailBody        = '';
        this.emailLoadError   = null;
        this.showEmailModal   = true;

        getEmailDraft({ accountId: this.emailAccountId })
            .then(draft => {
                this.emailSubject = draft.subject;
                this.emailBody    = draft.body;
            })
            .catch(err => {
                this.emailLoadError = err?.body?.message || 'Could not load email draft.';
            });
    }

    handleEmailSubjectChange(evt) {
        this.emailSubject = evt.target.value;
    }

    handleEmailBodyChange(evt) {
        this.emailBody = evt.target.value;
    }

    handleEmailCancel() {
        this.showEmailModal = false;
    }

    handleEmailSend() {
        this.emailSending = true;
        sendMeetingEmail({
            accountId: this.emailAccountId,
            subject:   this.emailSubject,
            body:      this.emailBody
        })
        .then(() => {
            this.emailSending   = false;
            this.showEmailModal = false;
            this.dispatchEvent(new ShowToastEvent({
                title:   'Email sent',
                message: `Meeting request sent to ${this.emailAccountName}.`,
                variant: 'success'
            }));
        })
        .catch(err => {
            this.emailSending = false;
            this.dispatchEvent(new ShowToastEvent({
                title:   'Error',
                message: err?.body?.message || 'Could not send email.',
                variant: 'error'
            }));
        });
    }
}
