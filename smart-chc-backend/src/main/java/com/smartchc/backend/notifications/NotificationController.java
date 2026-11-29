package com.smartchc.backend.notifications;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import java.util.UUID;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {
    private final NotificationService notifications;

    public NotificationController(NotificationService notifications) {
        this.notifications = notifications;
    }

    @GetMapping
    public NotificationService.NotificationPage list(Authentication auth,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return notifications.notifications(auth.getName(), page, size);
    }

    @GetMapping("/unread-count")
    public NotificationService.UnreadCount unreadCount(Authentication auth) {
        return notifications.unreadCount(auth.getName());
    }

    @PatchMapping("/{id}/read")
    public NotificationService.NotificationView markRead(@PathVariable UUID id, Authentication auth) {
        return notifications.markRead(auth.getName(), id);
    }

    @PatchMapping("/read-all")
    public NotificationService.ReadAllResult markAllRead(Authentication auth) {
        return notifications.markAllRead(auth.getName());
    }
}
