package com.smartchc.backend.administration;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.*;

@RestController @RequestMapping("/api")
public class GovernanceController {
    private final JdbcTemplate db;
    public GovernanceController(JdbcTemplate db) { this.db=db; }

    @PostMapping("/rentals/{rentalId}/reviews") @ResponseStatus(HttpStatus.CREATED) @Transactional
    public Map<String,Object> review(@PathVariable UUID rentalId,@Valid @RequestBody ReviewBody b,Authentication a) {
        UUID author=userId(a); Map<String,Object> r=db.queryForMap("SELECT * FROM rentals WHERE id=?",rentalId);
        if(!"COMPLETED".equals(r.get("status"))) throw new ResponseStatusException(HttpStatus.CONFLICT,"Reviews require a completed rental");
        UUID owner=(UUID)r.get("owner_user_id"),renter=(UUID)r.get("renter_user_id");
        UUID subject=author.equals(owner)?renter:author.equals(renter)?owner:null;
        if(subject==null) throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Only rental participants can review");
        UUID id=UUID.randomUUID(); db.update("INSERT INTO reviews(id,rental_id,author_user_id,subject_user_id,equipment_id,rating,comment) VALUES(?,?,?,?,?,?,?)",id,rentalId,author,subject,r.get("equipment_id"),b.rating(),b.comment()); return db.queryForMap("SELECT * FROM reviews WHERE id=?",id);
    }
    @GetMapping("/rentals/{rentalId}/reviews") public List<Map<String,Object>> reviews(@PathVariable UUID rentalId,Authentication a) {
        Map<String,Object> rental=db.queryForMap("SELECT * FROM rentals WHERE id=?",rentalId); UUID uid=userId(a);
        if(!uid.equals(rental.get("owner_user_id"))&&!uid.equals(rental.get("renter_user_id"))) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        return db.queryForList("SELECT id,author_user_id,subject_user_id,rating,comment,created_at FROM reviews WHERE rental_id=? ORDER BY created_at",rentalId);
    }
    @PostMapping("/complaints") @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> complaint(@Valid @RequestBody ComplaintBody b,Authentication a) {
        UUID id=UUID.randomUUID(),uid=userId(a);
        if(b.rentalId()!=null) {
            Map<String,Object> r=db.queryForMap("SELECT owner_user_id,renter_user_id FROM rentals WHERE id=?",b.rentalId());
            if(!uid.equals(r.get("owner_user_id"))&&!uid.equals(r.get("renter_user_id"))) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
            UUID other=uid.equals(r.get("owner_user_id"))?(UUID)r.get("renter_user_id"):(UUID)r.get("owner_user_id");
            if(b.againstUserId()!=null&&!b.againstUserId().equals(other)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"A rental complaint can only name the other rental participant");
        } else if(b.againstUserId()!=null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"A user target must be tied to a rental involving that user");
        db.update("INSERT INTO complaints(id,rental_id,opened_by,against_user_id,category,description) VALUES(?,?,?,?,?,?)",id,b.rentalId(),uid,b.againstUserId(),b.category(),b.description()); return db.queryForMap("SELECT * FROM complaints WHERE id=?",id);
    }
    @GetMapping("/complaints/mine") public List<Map<String,Object>> myComplaints(Authentication a) { return db.queryForList("SELECT * FROM complaints WHERE opened_by=? ORDER BY created_at DESC",userId(a)); }
    @GetMapping("/admin/complaints") @PreAuthorize("hasRole('ADMIN')") public List<Map<String,Object>> complaints() { return db.queryForList("SELECT * FROM complaints ORDER BY created_at DESC LIMIT 300"); }
    @PatchMapping("/admin/complaints/{id}") @PreAuthorize("hasRole('ADMIN')") @Transactional
    public Map<String,Object> resolve(@PathVariable UUID id,@Valid @RequestBody ComplaintDecision b,Authentication a) {
        UUID admin=userId(a); Map<String,Object> before=db.queryForMap("SELECT * FROM complaints WHERE id=?",id); String status=b.status();
        if(!Set.of("UNDER_REVIEW","RESOLVED","DISMISSED").contains(status)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Unsupported complaint status");
        db.update("UPDATE complaints SET status=?,assigned_admin_id=?,resolution=?,resolved_at=CASE WHEN ? IN ('RESOLVED','DISMISSED') THEN now() ELSE NULL END WHERE id=?",status,admin,b.resolution(),status,id);
        audit(admin,"COMPLAINT_"+status,"complaints",id,b.resolution(),before,Map.of("status",status,"resolution",b.resolution()==null?"":b.resolution())); return db.queryForMap("SELECT * FROM complaints WHERE id=?",id);
    }
    @GetMapping("/governance/notifications") public List<Map<String,Object>> notifications(Authentication a) { return db.queryForList("SELECT * FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 100",userId(a)); }
    @PatchMapping("/governance/notifications/{id}/read") public Map<String,Object> markRead(@PathVariable UUID id,Authentication a) {
        int n=db.update("UPDATE notifications SET read_at=COALESCE(read_at,now()) WHERE id=? AND user_id=?",id,userId(a)); if(n==0) throw new ResponseStatusException(HttpStatus.NOT_FOUND); return db.queryForMap("SELECT * FROM notifications WHERE id=?",id);
    }
    @PatchMapping("/admin/users/{id}/status") @PreAuthorize("hasRole('ADMIN')") @Transactional
    public Map<String,Object> userStatus(@PathVariable UUID id,@Valid @RequestBody UserStatus b,Authentication a) {
        UUID admin=userId(a); if(admin.equals(id)&&"SUSPENDED".equals(b.status())) throw new ResponseStatusException(HttpStatus.CONFLICT,"Admins cannot suspend their own account");
        Map<String,Object> before=db.queryForMap("SELECT id,email,status FROM users WHERE id=?",id);
        if(!Set.of("ACTIVE","SUSPENDED","CLOSED").contains(b.status())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        db.update("UPDATE users SET status=?,updated_at=now() WHERE id=?",b.status(),id);
        audit(admin,"USER_STATUS_"+b.status(),"users",id,b.reason(),before,Map.of("status",b.status())); return db.queryForMap("SELECT id,email,status,created_at FROM users WHERE id=?",id);
    }
    @GetMapping("/admin/audit-logs") @PreAuthorize("hasRole('ADMIN')") public List<Map<String,Object>> auditLogs(@RequestParam(required=false) String entityType,@RequestParam(required=false) UUID entityId) {
        return db.queryForList("SELECT * FROM admin_audit_logs WHERE (CAST(? AS text) IS NULL OR entity_type=CAST(? AS text)) AND (CAST(? AS uuid) IS NULL OR entity_id=CAST(? AS uuid)) ORDER BY created_at DESC LIMIT 500",entityType,entityType,entityId,entityId);
    }
    private UUID userId(Authentication a) { return db.queryForObject("SELECT id FROM users WHERE email=?",UUID.class,a.getName()); }
    private void audit(UUID actor,String action,String type,UUID id,String reason,Object before,Object after) { db.update("INSERT INTO admin_audit_logs(actor_user_id,action,entity_type,entity_id,reason,before_data,after_data) VALUES(?,?,?,?,?,?::jsonb,?::jsonb)",actor,action,type,id,reason,json(before),json(after)); }
    private String json(Object o) { try{return new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(o);}catch(Exception e){return "{}";} }
    public record ReviewBody(@Min(1) @Max(5) short rating,@Size(max=4000) String comment) {}
    public record ComplaintBody(UUID rentalId,UUID againstUserId,@NotBlank @Size(max=32) String category,@NotBlank @Size(max=5000) String description) {}
    public record ComplaintDecision(@NotBlank String status,@Size(max=4000) String resolution) {}
    public record UserStatus(@NotBlank String status,@NotBlank @Size(max=500) String reason) {}
}
