(module
 (type $0 (func (param i32 i32) (result i32)))
 (type $1 (func (param i32) (result i32)))
 (type $2 (func (param i32 i32 i32) (result i32)))
 (type $3 (func (param i32 i32 i32 i32)))
 (type $4 (func (param i32 i32 i32)))
 (type $5 (func (param i32 i32) (result f64)))
 (memory $0 0)
 (table $0 1 1 funcref)
 (elem $0 (i32.const 1))
 (export "fib" (func $assembly/index/fib))
 (export "mandelbrot" (func $assembly/index/mandelbrot))
 (export "matmul" (func $assembly/index/matmul))
 (export "sieve" (func $assembly/index/sieve))
 (export "quicksort" (func $assembly/index/quicksort))
 (export "sumF64" (func $assembly/index/sumF64))
 (export "add" (func $assembly/index/add))
 (export "memory" (memory $0))
 (func $assembly/index/fib (param $0 i32) (result i32)
  local.get $0
  i32.const 2
  i32.lt_s
  if (result i32)
   local.get $0
  else
   local.get $0
   i32.const 1
   i32.sub
   call $assembly/index/fib
   local.get $0
   i32.const 2
   i32.sub
   call $assembly/index/fib
   i32.add
  end
  return
 )
 (func $assembly/index/mandelbrot (param $0 i32) (param $1 i32) (param $2 i32) (result i32)
  (local $3 i32)
  (local $4 f64)
  (local $5 f64)
  (local $6 i32)
  (local $7 f64)
  (local $8 i32)
  (local $9 f64)
  (local $10 f64)
  (local $11 f64)
  (local $12 i32)
  (local $13 f64)
  i32.const 0
  local.set $3
  local.get $0
  f64.convert_i32_s
  local.set $4
  local.get $1
  f64.convert_i32_s
  local.set $5
  i32.const 0
  local.set $6
  loop $for-loop|0
   local.get $6
   local.get $1
   i32.lt_s
   if
    local.get $6
    f64.convert_i32_s
    local.get $5
    f64.div
    f64.const 2
    f64.mul
    f64.const 1
    f64.sub
    local.set $7
    i32.const 0
    local.set $8
    loop $for-loop|1
     local.get $8
     local.get $0
     i32.lt_s
     if
      local.get $8
      f64.convert_i32_s
      local.get $4
      f64.div
      f64.const 3.5
      f64.mul
      f64.const 2.5
      f64.sub
      local.set $9
      f64.const 0
      local.set $10
      f64.const 0
      local.set $11
      i32.const 0
      local.set $12
      loop $while-continue|2
       local.get $12
       local.get $2
       i32.lt_s
       if (result i32)
        local.get $10
        local.get $10
        f64.mul
        local.get $11
        local.get $11
        f64.mul
        f64.add
        f64.const 4
        f64.le
       else
        i32.const 0
       end
       if
        local.get $10
        local.get $10
        f64.mul
        local.get $11
        local.get $11
        f64.mul
        f64.sub
        local.get $9
        f64.add
        local.set $13
        f64.const 2
        local.get $10
        f64.mul
        local.get $11
        f64.mul
        local.get $7
        f64.add
        local.set $11
        local.get $13
        local.set $10
        local.get $12
        i32.const 1
        i32.add
        local.set $12
        br $while-continue|2
       end
      end
      local.get $3
      local.get $12
      i32.add
      local.set $3
      local.get $8
      i32.const 1
      i32.add
      local.set $8
      br $for-loop|1
     end
    end
    local.get $6
    i32.const 1
    i32.add
    local.set $6
    br $for-loop|0
   end
  end
  local.get $3
  return
 )
 (func $assembly/index/matmul (param $0 i32) (param $1 i32) (param $2 i32) (param $3 i32)
  (local $4 i32)
  (local $5 i32)
  (local $6 i32)
  (local $7 i32)
  (local $8 i32)
  (local $9 i32)
  (local $10 f64)
  (local $11 i32)
  (local $12 i32)
  (local $13 i32)
  local.get $3
  i32.const 3
  i32.shl
  local.set $4
  i32.const 0
  local.set $5
  loop $for-loop|0
   local.get $5
   local.get $3
   i32.lt_s
   if
    local.get $2
    local.get $5
    local.get $4
    i32.mul
    i32.add
    local.set $6
    i32.const 0
    local.set $7
    loop $for-loop|1
     local.get $7
     local.get $3
     i32.lt_s
     if
      local.get $6
      local.get $7
      i32.const 3
      i32.shl
      i32.add
      f64.const 0
      f64.store
      local.get $7
      i32.const 1
      i32.add
      local.set $7
      br $for-loop|1
     end
    end
    local.get $0
    local.get $5
    local.get $4
    i32.mul
    i32.add
    local.set $8
    i32.const 0
    local.set $9
    loop $for-loop|2
     local.get $9
     local.get $3
     i32.lt_s
     if
      local.get $8
      local.get $9
      i32.const 3
      i32.shl
      i32.add
      f64.load
      local.set $10
      local.get $1
      local.get $9
      local.get $4
      i32.mul
      i32.add
      local.set $11
      i32.const 0
      local.set $12
      loop $for-loop|3
       local.get $12
       local.get $3
       i32.lt_s
       if
        local.get $12
        i32.const 3
        i32.shl
        local.set $13
        local.get $6
        local.get $13
        i32.add
        local.get $6
        local.get $13
        i32.add
        f64.load
        local.get $10
        local.get $11
        local.get $13
        i32.add
        f64.load
        f64.mul
        f64.add
        f64.store
        local.get $12
        i32.const 1
        i32.add
        local.set $12
        br $for-loop|3
       end
      end
      local.get $9
      i32.const 1
      i32.add
      local.set $9
      br $for-loop|2
     end
    end
    local.get $5
    i32.const 1
    i32.add
    local.set $5
    br $for-loop|0
   end
  end
 )
 (func $assembly/index/sieve (param $0 i32) (param $1 i32) (result i32)
  (local $2 i32)
  (local $3 i32)
  (local $4 i32)
  (local $5 i32)
  local.get $0
  i32.const 1
  local.get $1
  i32.const 1
  i32.add
  memory.fill
  local.get $0
  i32.const 0
  i32.store8
  local.get $1
  i32.const 1
  i32.ge_s
  if
   local.get $0
   i32.const 1
   i32.add
   i32.const 0
   i32.store8
  end
  i32.const 2
  local.set $2
  loop $for-loop|0
   local.get $2
   local.get $2
   i32.mul
   local.get $1
   i32.le_s
   if
    local.get $0
    local.get $2
    i32.add
    i32.load8_u
    if
     local.get $2
     local.get $2
     i32.mul
     local.set $3
     loop $for-loop|1
      local.get $3
      local.get $1
      i32.le_s
      if
       local.get $0
       local.get $3
       i32.add
       i32.const 0
       i32.store8
       local.get $3
       local.get $2
       i32.add
       local.set $3
       br $for-loop|1
      end
     end
    end
    local.get $2
    i32.const 1
    i32.add
    local.set $2
    br $for-loop|0
   end
  end
  i32.const 0
  local.set $4
  i32.const 0
  local.set $5
  loop $for-loop|2
   local.get $5
   local.get $1
   i32.le_s
   if
    local.get $4
    local.get $0
    local.get $5
    i32.add
    i32.load8_u
    i32.add
    local.set $4
    local.get $5
    i32.const 1
    i32.add
    local.set $5
    br $for-loop|2
   end
  end
  local.get $4
  return
 )
 (func $assembly/index/quicksort (param $0 i32) (param $1 i32) (param $2 i32)
  (local $3 i32)
  (local $4 i32)
  (local $5 i32)
  (local $6 i32)
  (local $7 i32)
  (local $8 i32)
  (local $9 i32)
  (local $10 i32)
  (local $11 i32)
  (local $12 i32)
  (local $13 i32)
  (local $14 i32)
  (local $15 i32)
  (local $16 i32)
  (local $17 i32)
  (local $18 i32)
  (local $19 i32)
  (local $20 i32)
  (local $21 i32)
  (local $22 i32)
  loop $while-continue|0
   local.get $1
   local.get $2
   i32.lt_s
   if
    block $assembly/index/ld|inlined.0 (result i32)
     local.get $0
     local.set $3
     local.get $1
     local.get $2
     local.get $1
     i32.sub
     i32.const 1
     i32.shr_s
     i32.add
     local.set $4
     local.get $3
     local.get $4
     i32.const 2
     i32.shl
     i32.add
     i32.load
     br $assembly/index/ld|inlined.0
    end
    local.set $5
    local.get $1
    local.set $6
    local.get $2
    local.set $7
    loop $while-continue|1
     local.get $6
     local.get $7
     i32.le_s
     if
      loop $while-continue|2
       block $assembly/index/ld|inlined.1 (result i32)
        local.get $0
        local.set $8
        local.get $6
        local.set $9
        local.get $8
        local.get $9
        i32.const 2
        i32.shl
        i32.add
        i32.load
        br $assembly/index/ld|inlined.1
       end
       local.get $5
       i32.lt_s
       if
        local.get $6
        i32.const 1
        i32.add
        local.set $6
        br $while-continue|2
       end
      end
      loop $while-continue|3
       block $assembly/index/ld|inlined.2 (result i32)
        local.get $0
        local.set $10
        local.get $7
        local.set $11
        local.get $10
        local.get $11
        i32.const 2
        i32.shl
        i32.add
        i32.load
        br $assembly/index/ld|inlined.2
       end
       local.get $5
       i32.gt_s
       if
        local.get $7
        i32.const 1
        i32.sub
        local.set $7
        br $while-continue|3
       end
      end
      local.get $6
      local.get $7
      i32.le_s
      if
       block $assembly/index/ld|inlined.3 (result i32)
        local.get $0
        local.set $12
        local.get $6
        local.set $13
        local.get $12
        local.get $13
        i32.const 2
        i32.shl
        i32.add
        i32.load
        br $assembly/index/ld|inlined.3
       end
       local.set $14
       local.get $0
       local.set $17
       local.get $6
       local.set $18
       block $assembly/index/ld|inlined.4 (result i32)
        local.get $0
        local.set $15
        local.get $7
        local.set $16
        local.get $15
        local.get $16
        i32.const 2
        i32.shl
        i32.add
        i32.load
        br $assembly/index/ld|inlined.4
       end
       local.set $19
       local.get $17
       local.get $18
       i32.const 2
       i32.shl
       i32.add
       local.get $19
       i32.store
       local.get $0
       local.set $20
       local.get $7
       local.set $21
       local.get $14
       local.set $22
       local.get $20
       local.get $21
       i32.const 2
       i32.shl
       i32.add
       local.get $22
       i32.store
       local.get $6
       i32.const 1
       i32.add
       local.set $6
       local.get $7
       i32.const 1
       i32.sub
       local.set $7
      end
      br $while-continue|1
     end
    end
    local.get $7
    local.get $1
    i32.sub
    local.get $2
    local.get $6
    i32.sub
    i32.lt_s
    if
     local.get $0
     local.get $1
     local.get $7
     call $assembly/index/quicksort
     local.get $6
     local.set $1
    else
     local.get $0
     local.get $6
     local.get $2
     call $assembly/index/quicksort
     local.get $7
     local.set $2
    end
    br $while-continue|0
   end
  end
 )
 (func $assembly/index/sumF64 (param $0 i32) (param $1 i32) (result f64)
  (local $2 f64)
  (local $3 i32)
  f64.const 0
  local.set $2
  i32.const 0
  local.set $3
  loop $for-loop|0
   local.get $3
   local.get $1
   i32.lt_s
   if
    local.get $2
    local.get $0
    local.get $3
    i32.const 3
    i32.shl
    i32.add
    f64.load
    f64.add
    local.set $2
    local.get $3
    i32.const 1
    i32.add
    local.set $3
    br $for-loop|0
   end
  end
  local.get $2
  return
 )
 (func $assembly/index/add (param $0 i32) (param $1 i32) (result i32)
  local.get $0
  local.get $1
  i32.add
  return
 )
)
