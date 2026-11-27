package com.smartchc.backend.availability;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDate;
import java.util.*;

@RestController @RequestMapping("/api")
public class AvailabilityController {
    private final JdbcTemplate db;
    public AvailabilityController(JdbcTemplate db) { this.db=db; }
    @GetMapping("/equipment/{id}/availability") public Availability availability(@PathVariable UUID id,@RequestParam LocalDate startDate,@RequestParam LocalDate endDate) {
        if(endDate.isBefore(startDate)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid date range");
        Boolean active=db.queryForObject("SELECT EXISTS(SELECT 1 FROM equipment_listings WHERE id=? AND status='ACTIVE')",Boolean.class,id);
        if(!Boolean.TRUE.equals(active)) throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Active equipment listing not found");
        int blocked=db.queryForObject("SELECT count(*) FROM equipment_blocked_periods WHERE equipment_id=? AND start_date<=? AND end_date>=?",Integer.class,id,endDate,startDate);
        int rented=db.queryForObject("SELECT count(*) FROM rentals WHERE equipment_id=? AND status IN ('SCHEDULED','ACTIVE') AND start_date<=? AND planned_end_date>=?",Integer.class,id,endDate,startDate);
        return new Availability(blocked==0&&rented==0);
    }
    @GetMapping("/addresses") public List<Map<String,Object>> addresses(Authentication a) { return db.queryForList("SELECT * FROM farmer_addresses WHERE user_id=? ORDER BY is_default DESC,created_at DESC",userId(a)); }
    @PostMapping("/addresses") @ResponseStatus(HttpStatus.CREATED) @Transactional public Map<String,Object> addAddress(@Valid @RequestBody AddressBody b,Authentication a) {
        UUID uid=userId(a),id=UUID.randomUUID(); if(b.isDefault()) db.update("UPDATE farmer_addresses SET is_default=false WHERE user_id=?",uid);
        db.update("INSERT INTO farmer_addresses(id,user_id,label,line1,line2,village_town,district,state,postal_code,latitude,longitude,is_default) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",id,uid,b.label(),b.line1(),b.line2(),b.villageTown(),b.district(),b.state(),b.postalCode(),b.latitude(),b.longitude(),b.isDefault()); return db.queryForMap("SELECT * FROM farmer_addresses WHERE id=?",id);
    }
    @PutMapping("/addresses/{id}") @Transactional public Map<String,Object> updateAddress(@PathVariable UUID id,@Valid @RequestBody AddressBody b,Authentication a) {
        UUID uid=userId(a); if(b.isDefault()) db.update("UPDATE farmer_addresses SET is_default=false WHERE user_id=?",uid);
        int n=db.update("UPDATE farmer_addresses SET label=?,line1=?,line2=?,village_town=?,district=?,state=?,postal_code=?,latitude=?,longitude=?,is_default=? WHERE id=? AND user_id=?",b.label(),b.line1(),b.line2(),b.villageTown(),b.district(),b.state(),b.postalCode(),b.latitude(),b.longitude(),b.isDefault(),id,uid);
        if(n==0) throw new ResponseStatusException(HttpStatus.NOT_FOUND); return db.queryForMap("SELECT * FROM farmer_addresses WHERE id=?",id);
    }
    @DeleteMapping("/addresses/{id}") public void deleteAddress(@PathVariable UUID id,Authentication a) { if(db.update("DELETE FROM farmer_addresses WHERE id=? AND user_id=?",id,userId(a))==0) throw new ResponseStatusException(HttpStatus.NOT_FOUND); }
    @PostMapping("/equipment/{id}/blocked-periods") @ResponseStatus(HttpStatus.CREATED) @Transactional public Map<String,Object> block(@PathVariable UUID id,@Valid @RequestBody BlockBody b,Authentication a) {
        if(b.endDate().isBefore(b.startDate())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"End date must be on or after start date");
        UUID uid=userId(a); boolean owns=db.queryForObject("SELECT EXISTS(SELECT 1 FROM equipment_listings WHERE id=? AND owner_user_id=?)",Boolean.class,id,uid); if(!owns) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        db.queryForObject("SELECT id FROM equipment_listings WHERE id=? FOR UPDATE",UUID.class,id);
        Integer count=db.queryForObject("SELECT count(*) FROM rentals WHERE equipment_id=? AND status IN ('SCHEDULED','ACTIVE') AND start_date<=? AND planned_end_date>=?",Integer.class,id,b.endDate(),b.startDate()); if(count>0) throw new ResponseStatusException(HttpStatus.CONFLICT,"Cannot block dates reserved by a rental");
        UUID block=UUID.randomUUID(); db.update("INSERT INTO equipment_blocked_periods(id,equipment_id,start_date,end_date,reason,note,created_by) VALUES(?,?,?,?,?,?,?)",block,id,b.startDate(),b.endDate(),b.reason(),b.note(),uid); return db.queryForMap("SELECT * FROM equipment_blocked_periods WHERE id=?",block);
    }
    @DeleteMapping("/equipment/{id}/blocked-periods/{blockId}") @Transactional public void unblock(@PathVariable UUID id,@PathVariable UUID blockId,Authentication a) {
        UUID uid=userId(a); int n=db.update("DELETE FROM equipment_blocked_periods bp USING equipment_listings e WHERE bp.id=? AND bp.equipment_id=e.id AND e.id=? AND e.owner_user_id=?",blockId,id,uid); if(n==0) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }
    private UUID userId(Authentication a) { return db.queryForObject("SELECT id FROM users WHERE email=?",UUID.class,a.getName()); }
    public record Availability(boolean available) {}
    public record AddressBody(@Size(max=40) String label,@NotBlank @Size(max=200) String line1,@Size(max=200) String line2,@NotBlank @Size(max=120) String villageTown,@NotBlank @Size(max=120) String district,@NotBlank @Size(max=120) String state,@Size(max=20) String postalCode,@DecimalMin("-90") @DecimalMax("90") Double latitude,@DecimalMin("-180") @DecimalMax("180") Double longitude,boolean isDefault) {}
    public record BlockBody(@NotNull LocalDate startDate,@NotNull LocalDate endDate,@NotBlank @Pattern(regexp="MAINTENANCE|OWNER_UNAVAILABLE|OTHER") String reason,@Size(max=1000) String note) {}
}
