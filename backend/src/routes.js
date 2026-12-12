import { Router } from 'express';
import { authenticate } from './middleware/authenticate.js';
import { userLimiter } from './middleware/rateLimiters.js';
import { activityRoutes } from './modules/activities/activity.routes.js';
import { dashboardRoutes } from './modules/dashboard/dashboard.routes.js';
import { itemRoutes } from './modules/items/item.routes.js';
import { jobRunRoutes } from './modules/jobRuns/jobRun.routes.js';
import { notificationRoutes } from './modules/notifications/notification.routes.js';
import { sessionRoutes } from './modules/sessions/session.routes.js';
import { sslCertificateRoutes } from './modules/sslCertificates/sslCertificate.routes.js';
import { userRoutes } from './modules/users/user.routes.js';

export const apiRoutes = Router();

// Public, or protected by their own secret
apiRoutes.use(sessionRoutes);
apiRoutes.use(jobRunRoutes);

// Everything below needs a logged-in, active user
apiRoutes.use(authenticate, userLimiter);
apiRoutes.use(notificationRoutes);
apiRoutes.use(userRoutes);
apiRoutes.use(itemRoutes);
apiRoutes.use(activityRoutes);
apiRoutes.use(dashboardRoutes);
apiRoutes.use(sslCertificateRoutes);
