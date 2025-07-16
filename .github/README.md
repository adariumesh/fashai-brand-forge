# 🚀 CI/CD Pipeline Documentation

This directory contains the complete CI/CD pipeline for **Promptheos** - designed for business-critical performance and conversion optimization.

## 📋 Workflows Overview

### 🔄 `ci.yml` - Main CI/CD Pipeline
**Triggers:** Push to `main`/`develop`, Pull requests
**Purpose:** Complete quality gates, testing, building, and deployment

**Jobs:**
1. **🔍 Quality Gates** - Linting, type checking, security audit
2. **🧪 Tests** - Unit, integration, and E2E testing (parallel execution)
3. **🏗️ Build** - Production build with bundle size validation (<25KB main bundle)
4. **🔒 Security** - Snyk security scanning
5. **⚡ Performance** - Lighthouse CI with business-critical thresholds
6. **🚀 Deploy Staging** - Auto-deploy to staging on `develop`
7. **🎯 Deploy Production** - Auto-deploy to production on `main`
8. **🔔 Notifications** - Slack notifications for deployment status

### 🛡️ `quality-gates.yml` - Daily Quality Monitoring
**Triggers:** Daily at 2 AM UTC, workflow calls
**Purpose:** Continuous code quality and business compliance monitoring

**Business-Critical Checks:**
- Bundle size under 25KB (impulse buying optimization)
- TypeScript strict compliance
- Security vulnerability scanning
- License compliance
- Performance baseline maintenance
- Conversion path verification

### ⚡ `performance-monitoring.yml` - Performance Tracking
**Triggers:** Every 6 hours, code changes, manual
**Purpose:** Continuous performance monitoring aligned with business KPIs

**Key Features:**
- **Bundle Analysis:** 97% size reduction compliance monitoring
- **Lighthouse Audits:** 90% performance score requirement (conversion critical)
- **Real User Monitoring:** Web Vitals and error tracking setup verification
- **Regression Detection:** Performance baseline comparison
- **Business Impact Dashboard:** CLAUDE.md compliance reporting

### 🚀 `release.yml` - Release Automation
**Triggers:** Git tags (`v*`), manual dispatch
**Purpose:** Automated release creation and production deployment

**Release Process:**
1. **Validation:** Full test suite + bundle requirements
2. **Release Creation:** GitHub release with detailed metrics
3. **Production Deployment:** Vercel deployment with verification
4. **Notifications:** Team alerts with performance metrics

## 🎯 Business-Critical Requirements

All workflows enforce requirements from `CLAUDE.md`:

### ⚡ Performance Requirements
- **Main bundle:** <25KB (gzipped) - *Impulse buying optimization*
- **Load time:** <3 seconds - *60-second purchase flow target*
- **Lighthouse score:** >90% - *Conversion rate optimization*
- **Mobile performance:** Optimized for 70% mobile traffic

### 🔒 Security Requirements
- **Zero high-severity vulnerabilities**
- **Dependency security scanning**
- **License compliance checking**
- **Code quality gates**

### 📊 Quality Gates
- **TypeScript strict mode:** 100% compliance
- **Test coverage:** Unit, integration, E2E
- **Accessibility:** >95% score for trust building
- **SEO:** >90% score for discoverability

## 🛠️ Required Secrets

Configure these in GitHub repository settings:

### Deployment
- `VERCEL_TOKEN` - Vercel deployment token
- `VERCEL_ORG_ID` - Vercel organization ID
- `VERCEL_PROJECT_ID` - Vercel project ID

### Security
- `SNYK_TOKEN` - Snyk security scanning token

### Monitoring
- `LHCI_GITHUB_APP_TOKEN` - Lighthouse CI GitHub app token
- `SLACK_WEBHOOK_URL` - Slack notifications webhook

## 📈 Performance Thresholds

### Bundle Size Limits
- **Main bundle:** 25KB (business requirement)
- **Vendor chunks:** Optimized splitting
- **Total JS:** <500KB across all chunks

### Lighthouse Scores
- **Performance:** >90% (conversion critical)
- **Accessibility:** >95% (trust building)
- **Best Practices:** >90%
- **SEO:** >90%

### Core Web Vitals
- **LCP:** <2.5s (largest contentful paint)
- **FID:** <100ms (first input delay)
- **CLS:** <0.1 (cumulative layout shift)

## 🚨 Failure Scenarios

### Build Failures
- **Bundle too large:** Blocks deployment, impacts conversion
- **Performance regression:** Alerts team, requires immediate fix
- **Security vulnerabilities:** Prevents merge, mandates patching
- **Test failures:** Blocks deployment, maintains quality

### Business Impact Alerts
- **Conversion paths broken:** Critical alert, immediate response
- **Mobile performance degraded:** High priority, affects 70% of users
- **Load time exceeded:** Business requirement violation

## 🔄 Workflow Triggers

### Automatic
- **Push to main:** Full pipeline + production deployment
- **Push to develop:** Full pipeline + staging deployment
- **Pull requests:** Quality gates + testing
- **Daily 2 AM:** Quality monitoring
- **Every 6 hours:** Performance monitoring

### Manual
- **Release creation:** Tag-based release workflow
- **Performance audit:** On-demand performance testing
- **Security scan:** Manual security review

## 📱 Monitoring & Alerts

### Slack Notifications
- Deployment status (success/failure)
- Performance regression alerts
- Security vulnerability notifications
- Release announcements

### Performance Dashboard
- Bundle size trends
- Lighthouse score history
- Core Web Vitals monitoring
- Business metric compliance

## 🎯 Business Alignment

This CI/CD pipeline directly supports the business mission from `CLAUDE.md`:

1. **"Transform any idea into wearable custom products through instant AI generation"**
   - Performance monitoring ensures <3s load times
   - Bundle optimization enables instant interactions

2. **"Success Metric: Landing page to completed purchase in under 60 seconds"**
   - Quality gates verify conversion path integrity
   - Performance thresholds maintain purchase flow speed

3. **"Mobile First: 70% of impulse purchases happen on mobile"**
   - Mobile performance monitoring and optimization
   - Responsive design compliance checking

4. **"Revenue Obsessed: Every decision evaluated by business impact"**
   - All thresholds align with conversion requirements
   - Performance metrics tied to business outcomes

## 🚀 Getting Started

1. **Configure secrets** in GitHub repository settings
2. **Push to develop** to test staging deployment
3. **Create PR** to test quality gates
4. **Merge to main** for production deployment
5. **Monitor dashboards** for ongoing performance

The pipeline is designed to maintain the highest standards while enabling rapid, reliable deployment of conversion-optimized features.