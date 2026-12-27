<docs lang="zh-CN">
动态嵌套表单项。
</docs>

<docs lang="en-US">
Dynamic nested form items.
</docs>

<script setup lang="ts">
import { MinusCircleOutlined, PlusOutlined } from '@antdv-next/icons'
import { reactive } from 'vue'

// The id is the stable key of a row. With the index as key, a removed row would pass its state on
// to the next one. It is no form field, so `finish` does not report it.
let nextId = 0
const createUser = () => ({ id: nextId++, first: '', last: '' })

const model = reactive({
  users: [createUser()],
})

function addUser() {
  model.users.push(createUser())
}

function removeUser(index: number) {
  model.users.splice(index, 1)
}

function handleFinish(values: any) {
  console.log('Received values of form:', values)
}
</script>

<template>
  <a-form
    name="dynamic_form_nest_item"
    :model="model"
    style="max-width: 600px"
    auto-complete="off"
    @finish="handleFinish"
  >
    <a-space v-for="(user, index) in model.users" :key="user.id" align="baseline" style="display: flex; margin-bottom: 8px">
      <a-form-item
        :name="['users', index, 'first']"
        :rules="[{ required: true, message: 'Missing first name' }]"
      >
        <a-input v-model:value="user.first" placeholder="First Name" />
      </a-form-item>
      <a-form-item
        :name="['users', index, 'last']"
        :rules="[{ required: true, message: 'Missing last name' }]"
      >
        <a-input v-model:value="user.last" placeholder="Last Name" />
      </a-form-item>
      <MinusCircleOutlined @click="removeUser(index)" />
    </a-space>

    <a-form-item>
      <a-button type="dashed" block @click="addUser">
        <template #icon>
          <PlusOutlined />
        </template>
        Add field
      </a-button>
    </a-form-item>

    <a-form-item>
      <a-button type="primary" html-type="submit">
        Submit
      </a-button>
    </a-form-item>
  </a-form>
</template>
